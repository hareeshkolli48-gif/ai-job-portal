import { useEffect, useRef, useState } from "react";
import { useLocation, useOutletContext } from "react-router";
import {
  FiArrowRight,
  FiFileText,
  FiGrid,
  FiMessageCircle,
  FiRefreshCw,
  FiSearch,
  FiSend,
  FiUser,
} from "react-icons/fi";
import API from "../api/api";
import { useWorkspace } from "../context/WorkspaceContext";
import { buildCareerFallbackResponse } from "../utils/chatCareerFallback";

const PAGE_LABELS = {
  "/dashboard": "Dashboard",
  "/search-job": "Search Job",
  "/applications": "Applications",
  "/ai-chatbot": "AI Chatbot",
  "/ai-resume-builder": "AI Resume Builder",
  "/profile": "Profile",
};

const TYPEWRITER_DELAY_MS = 12;
const TYPEWRITER_CHUNK_SIZE = 22;
const CHAT_STORAGE_PREFIX = "jobie-chat-v1";
const MAX_SAVED_MESSAGES = 24;
const DEFAULT_ASSISTANT_NOTE = {
  tone: "neutral",
  text: "Ready to help with candidate profiles, skill gaps, career paths, salary ranges, and portal questions.",
};

function wait(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function createMessage(text, sender, options = {}) {
  return {
    id: `${sender}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    text,
    sender,
    createdAt: options.createdAt || Date.now(),
    suggestions: Array.isArray(options.suggestions) ? options.suggestions : [],
  };
}

function getPageLabel(pathname) {
  return PAGE_LABELS[pathname] || "Dashboard";
}

function buildFocusPrompt(pageLabel) {
  return pageLabel === "AI Chatbot"
    ? "Candidate: React developer with 2 years experience in dashboards and UI work. Suggest 5 relevant job roles."
    : `What should I focus on first on the ${pageLabel} page?`;
}

function describeLocation(pageLabel) {
  return pageLabel === "AI Chatbot"
    ? "You're currently in the AI Chatbot area."
    : `You're currently on the ${pageLabel} page.`;
}

function buildWelcomeMessage(firstName, pageLabel) {
  return createMessage(
    `Hi ${firstName}! I'm your Jobie AI career assistant. Paste a candidate profile, candidate skills, job requirements, experience, and location to get role suggestions, missing skills, career path ideas, salary estimates, or portal help. ${describeLocation(pageLabel)}`,
    "bot",
    {
      suggestions: [
        "Suggest 5 job roles from this candidate profile.",
        "Compare my skills with a job description and list the gaps.",
        "Suggest a career path and salary range for this profile.",
      ],
    }
  );
}

function normalizeSuggestions(suggestions, pageLabel) {
  if (!Array.isArray(suggestions) || !suggestions.length) {
    return [
      buildFocusPrompt(pageLabel),
      "Compare my skills with a job description and list the gaps.",
      "Suggest a career path and salary range for this profile.",
    ];
  }

  return suggestions
    .map((item) => item?.toString().trim())
    .filter(Boolean)
    .slice(0, 3);
}

function buildLocalFallback(message, options) {
  const { applications = [], applicationStats, firstName, pageLabel, user } = options;
  const careerFallback = buildCareerFallbackResponse(message, {
    recentApplications: applications,
    user,
  });

  if (careerFallback) {
    return careerFallback;
  }

  const normalizedMessage = message.trim().toLowerCase();
  const greeting = firstName ? `${firstName}, ` : "";
  const statsLine = applicationStats.total
    ? ` You currently have ${applicationStats.total} tracked applications, ${applicationStats.review} in review, and ${applicationStats.interview} in interview.`
    : "";

  if (
    normalizedMessage.includes("password") ||
    normalizedMessage.includes("login") ||
    normalizedMessage.includes("sign in") ||
    normalizedMessage.includes("reset")
  ) {
    return {
      reply:
        "Jobie sign-in now uses only your username and password. If you forget the password, create a fresh local account from the sign-up screen.",
      suggestions: [
        "How do I create a new account?",
        "What username format should I use?",
        "How do I sign out safely?",
      ],
    };
  }

  if (
    normalizedMessage.includes("resume") ||
    normalizedMessage.includes("profile") ||
    normalizedMessage.includes("skill")
  ) {
    return {
      reply:
        `${greeting}use the AI Resume Builder to target one role at a time. Add the job description, fill in your skills, projects, and experience, then review the ATS tips before applying.`,
      suggestions: [
        "How do I write stronger project bullets here?",
        "What should I put in the job description field?",
        "How can I improve ATS match in this portal?",
      ],
    };
  }

  if (
    normalizedMessage.includes("application") ||
    normalizedMessage.includes("apply") ||
    normalizedMessage.includes("prepare") ||
    normalizedMessage.includes("cover letter") ||
    normalizedMessage.includes("interview") ||
    normalizedMessage.includes("review")
  ) {
    return {
      reply:
        `${greeting}to prepare a stronger application in Jobie, first choose one target role, tailor your resume in the AI Resume Builder, then use the Applications page as your follow-up queue. Start with Interview and Review items because they are closest to moving forward.${statsLine}`,
      suggestions: [
        "How should I tailor my resume before applying?",
        "How should I prioritize review-stage applications?",
        "What should I do after an interview update?",
      ],
    };
  }

  if (
    normalizedMessage.includes("job") ||
    normalizedMessage.includes("search") ||
    normalizedMessage.includes("role") ||
    normalizedMessage.includes("filter")
  ) {
    return {
      reply:
        `${greeting}use the Search Job page to filter by role, company, and location. Open the clearest-fit jobs first and apply where your skills match the job most closely.`,
      suggestions: [
        "Which filters matter most on Search Job?",
        "How do I shortlist jobs faster?",
        "When should I apply versus skip a role?",
      ],
    };
  }

  if (
    normalizedMessage.includes("dashboard") ||
    normalizedMessage.includes("chart") ||
    normalizedMessage.includes("stats")
  ) {
    return {
      reply:
        `${greeting}start on the Dashboard to compare applications, shortlisted roles, and interviews. Then move to Applications for the next action.${statsLine}`,
      suggestions: [
        "How do I read the dashboard metrics?",
        "What page should I open after Dashboard?",
        "What should I improve if interviews are low?",
      ],
    };
  }

  return {
    reply:
      `${greeting}I can help with candidate profile analysis, role matching, skill-gap review, career path planning, salary guidance, and Jobie portal support. ${describeLocation(pageLabel)}`,
    suggestions: [
      buildFocusPrompt(pageLabel),
      "Compare my skills with a job description and list the gaps.",
      "Suggest a career path and salary range for this profile.",
    ],
  };
}

function buildAssistantNote(source, message) {
  const normalizedMessage = message?.toLowerCase?.() || "";

  if (source === "openai") {
    return {
      tone: "openai",
      text: "Live AI career guidance is active for profile, skills, salary, and portal questions.",
    };
  }

  if (
    normalizedMessage.includes("api key") ||
    normalizedMessage.includes("placeholder") ||
    normalizedMessage.includes("401") ||
    normalizedMessage.includes("authentication")
  ) {
    return {
      tone: "fallback",
      text: "Fallback career guidance is active because the OpenAI API key in backend/.env is missing or invalid.",
    };
  }

  return {
    tone: "fallback",
    text: "Fallback career guidance is active because the AI backend is unavailable right now.",
  };
}

function buildHistoryPayload(messages) {
  return messages
    .slice(-8)
    .map((message) => ({
      role: message.sender === "user" ? "user" : "assistant",
      content: message.text,
    }))
    .filter((message) => message.content.trim());
}

function buildChatStorageKey(email) {
  return `${CHAT_STORAGE_PREFIX}:${(email || "guest").trim().toLowerCase()}`;
}

function normalizeStoredAssistantNote(note) {
  if (!note || typeof note !== "object") {
    return DEFAULT_ASSISTANT_NOTE;
  }

  const tone = typeof note.tone === "string" ? note.tone.trim() : "";
  const text = typeof note.text === "string" ? note.text.trim() : "";

  return {
    tone: tone || DEFAULT_ASSISTANT_NOTE.tone,
    text: text || DEFAULT_ASSISTANT_NOTE.text,
  };
}

function normalizeStoredMessages(rawMessages, pageLabel) {
  if (!Array.isArray(rawMessages)) {
    return [];
  }

  return rawMessages
    .map((message) => {
      const text = message?.text?.toString().trim();
      const sender = message?.sender === "user" ? "user" : "bot";

      if (!text) {
        return null;
      }

      return createMessage(text, sender, {
        createdAt:
          typeof message?.createdAt === "number" && Number.isFinite(message.createdAt)
            ? message.createdAt
            : Date.now(),
        suggestions:
          sender === "bot" ? normalizeSuggestions(message?.suggestions, pageLabel) : [],
      });
    })
    .filter(Boolean);
}

function readStoredChatSession(storageKey, firstName, pageLabel) {
  try {
    const rawSession = window.localStorage.getItem(storageKey);

    if (!rawSession) {
      return null;
    }

    const parsedSession = JSON.parse(rawSession);
    const storedMessages = normalizeStoredMessages(parsedSession?.messages, pageLabel);

    return {
      messages: storedMessages.length ? storedMessages : [buildWelcomeMessage(firstName, pageLabel)],
      input: typeof parsedSession?.input === "string" ? parsedSession.input : "",
      assistantNote: normalizeStoredAssistantNote(parsedSession?.assistantNote),
    };
  } catch {
    return null;
  }
}

function AIChatbot() {
  const location = useLocation();
  const { user } = useOutletContext();
  const {
    applications,
    applicationStats,
    unreadAlertCount,
    unreadMessageCount,
  } = useWorkspace();
  const firstName = user?.name?.split(" ")?.[0] || "there";
  const userEmail = user?.email || "guest";
  const pageLabel = getPageLabel(location.pathname);
  const [messages, setMessages] = useState(() => [buildWelcomeMessage(firstName, pageLabel)]);
  const [input, setInput] = useState("");
  const [assistantPhase, setAssistantPhase] = useState("idle");
  const [assistantNote, setAssistantNote] = useState(DEFAULT_ASSISTANT_NOTE);
  const [isSessionReady, setIsSessionReady] = useState(false);
  const messagesEndRef = useRef(null);
  const isMountedRef = useRef(true);
  const requestControllerRef = useRef(null);
  const chatStorageKey = buildChatStorageKey(userEmail);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      requestControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    setIsSessionReady(false);

    const storedSession = readStoredChatSession(chatStorageKey, firstName, pageLabel);

    setMessages(storedSession?.messages || [buildWelcomeMessage(firstName, pageLabel)]);
    setInput(storedSession?.input || "");
    setAssistantNote(storedSession?.assistantNote || DEFAULT_ASSISTANT_NOTE);
    setAssistantPhase("idle");
    setIsSessionReady(true);
  }, [chatStorageKey, firstName, pageLabel]);

  useEffect(() => {
    if (!isSessionReady) {
      return;
    }

    try {
      window.localStorage.setItem(
        chatStorageKey,
        JSON.stringify({
          messages: messages.slice(-MAX_SAVED_MESSAGES),
          input,
          assistantNote,
        })
      );
    } catch {
      // Ignore storage failures so chat can continue in memory.
    }
  }, [assistantNote, chatStorageKey, input, isSessionReady, messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: assistantPhase === "idle" ? "smooth" : "auto",
    });
  }, [assistantPhase, messages]);

  const isSending = assistantPhase !== "idle";
  const quickPrompts = [
    {
      title: "Match roles",
      hint: "Suggest 5 roles",
      prompt:
        "Candidate: React developer with 2 years experience building dashboards, landing pages, and responsive UI.\nSuggest 5 relevant job roles. Consider skills, experience, and previous interests.",
      icon: FiFileText,
    },
    {
      title: "Find skill gaps",
      hint: "Compare skills",
      prompt:
        "Candidate Skills: React, JavaScript, CSS, HTML\nJob Requirements: React, TypeScript, Accessibility, Responsive Design\nCompare candidate skills with job requirements. List missing skills and suggest how to improve.",
      icon: FiGrid,
    },
    {
      title: "Plan career path",
      hint: "Next roles",
      prompt:
        "Skills: Python, SQL, Data Analysis, Prompt Engineering\nExperience: 2 years\nLocation: Bengaluru, India\nBased on current skills and experience, suggest a career path. Include next roles and required skills.",
      icon: FiSearch,
    },
    {
      title: "Estimate salary",
      hint: "Pay range",
      prompt:
        "Skills: React, TypeScript, Node.js\nExperience: 3 years\nLocation: Bengaluru, India\nEstimate salary range based on skills, experience, and location.",
      icon: FiUser,
    },
  ];

  const revealAssistantReply = async (reply, suggestions) => {
    const assistantMessage = createMessage("", "bot");
    const normalizedSuggestions = normalizeSuggestions(suggestions, pageLabel);

    setMessages((currentMessages) => [...currentMessages, assistantMessage]);

    if (!reply.trim()) {
      setMessages((currentMessages) =>
        currentMessages.map((message) =>
          message.id === assistantMessage.id
            ? {
                ...message,
                text: "I'm ready to help with your Jobie portal questions.",
                suggestions: normalizedSuggestions,
              }
            : message
        )
      );
      return;
    }

    for (
      let visibleCharacters = TYPEWRITER_CHUNK_SIZE;
      visibleCharacters < reply.length + TYPEWRITER_CHUNK_SIZE;
      visibleCharacters += TYPEWRITER_CHUNK_SIZE
    ) {
      if (!isMountedRef.current) {
        return;
      }

      const nextText = reply.slice(0, visibleCharacters);
      const isComplete = visibleCharacters >= reply.length;

      setMessages((currentMessages) =>
        currentMessages.map((message) =>
          message.id === assistantMessage.id
            ? {
                ...message,
                text: nextText,
                suggestions: isComplete ? normalizedSuggestions : [],
              }
            : message
        )
      );

      if (!isComplete) {
        await wait(TYPEWRITER_DELAY_MS);
      }
    }
  };

  const sendMessage = async (draftMessage = input) => {
    const trimmedMessage = draftMessage.trim();

    if (!trimmedMessage || isSending) {
      return;
    }

    const userMessage = createMessage(trimmedMessage, "user");
    const historyPayload = buildHistoryPayload(messages);
    const contextPayload = {
      page: pageLabel,
      userName: user?.name || "",
      userTitle: user?.title || "",
      userLocation: user?.location || "",
      userCompany: user?.company || "",
      applicationStats,
      recentApplications: applications.slice(0, 3).map((application) => ({
        title: application.title,
        company: application.company,
        status: application.status,
        score: application.score,
        submittedAtLabel: application.submittedAtLabel,
      })),
      unreadMessageCount,
      unreadAlertCount,
    };

    setMessages((currentMessages) => [...currentMessages, userMessage]);
    setInput("");
    setAssistantPhase("waiting");

    const controller = new AbortController();
    requestControllerRef.current = controller;

    try {
      const { data } = await API.post("/chat", {
        message: trimmedMessage,
        history: historyPayload,
        context: contextPayload,
      }, {
        signal: controller.signal,
      });

      if (!isMountedRef.current || requestControllerRef.current !== controller) {
        return;
      }

      const reply = data?.reply?.toString().trim();
      const suggestions = data?.suggestions;
      const source = data?.source === "openai" ? "openai" : "fallback";
      const fallback = buildLocalFallback(trimmedMessage, {
        applications,
        applicationStats,
        firstName,
        pageLabel,
        user,
      });

      setAssistantNote(buildAssistantNote(source, data?.message));
      setAssistantPhase("typing");
      await revealAssistantReply(reply || fallback.reply, suggestions || fallback.suggestions);
    } catch (error) {
      if (
        error?.code === "ERR_CANCELED" ||
        error?.name === "CanceledError" ||
        error?.name === "AbortError"
      ) {
        return;
      }

      if (!isMountedRef.current || requestControllerRef.current !== controller) {
        return;
      }

      const fallback = buildLocalFallback(trimmedMessage, {
        applications,
        applicationStats,
        firstName,
        pageLabel,
        user,
      });

      setAssistantNote(buildAssistantNote("fallback"));
      setAssistantPhase("typing");
      await revealAssistantReply(fallback.reply, fallback.suggestions);
    } finally {
      const isCurrentRequest = requestControllerRef.current === controller;

      if (isCurrentRequest) {
        requestControllerRef.current = null;
        if (isMountedRef.current) {
          setAssistantPhase("idle");
        }
      }
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await sendMessage();
  };

  const handleComposerKeyDown = async (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      await sendMessage();
    }
  };

  const handleResetConversation = () => {
    requestControllerRef.current?.abort();
    requestControllerRef.current = null;
    setMessages([buildWelcomeMessage(firstName, pageLabel)]);
    setInput("");
    setAssistantNote(DEFAULT_ASSISTANT_NOTE);
    setAssistantPhase("idle");
  };

  return (
    <div className="assistant-layout">
      <section className="panel assistant-sidebar">
        <div className="assistant-sidebar__intro">
          <span className="section-chip">Career AI Assistant</span>
          <h2>Analyze candidate fit, career paths, and salary in real time</h2>
          <p>
            Paste a candidate profile, candidate skills, job requirements, experience, and
            location. The assistant can suggest roles, compare gaps, outline next career moves,
            estimate salary, and still help with Jobie portal workflows.
          </p>
        </div>

        <div className="assistant-live-grid">
          <article className="assistant-live-card">
            <span>Current page</span>
            <strong>{pageLabel}</strong>
          </article>
          <article className="assistant-live-card">
            <span>Tracked applications</span>
            <strong>{applicationStats.total}</strong>
          </article>
          <article className="assistant-live-card">
            <span>Interview stage</span>
            <strong>{applicationStats.interview}</strong>
          </article>
          <article className="assistant-live-card">
            <span>Unread updates</span>
            <strong>{unreadMessageCount + unreadAlertCount}</strong>
          </article>
        </div>

        <div className="assistant-prompt-list">
          {quickPrompts.map((prompt) => {
            const Icon = prompt.icon;

            return (
              <button
                className="assistant-prompt"
                disabled={isSending}
                key={prompt.title}
                onClick={() => sendMessage(prompt.prompt)}
                type="button"
              >
                <div className="assistant-prompt__icon">
                  <Icon />
                </div>
                <div className="assistant-prompt__copy">
                  <strong>{prompt.title}</strong>
                  <span>{prompt.hint}</span>
                </div>
                <FiArrowRight />
              </button>
            );
          })}
        </div>

        <div className="assistant-tip-grid">
          <article className="assistant-tip">
            <strong>Best format</strong>
            <p>Use labels like Candidate, Candidate Skills, Job Requirements, Experience, and Location.</p>
          </article>
          <article className="assistant-tip">
            <strong>What it handles</strong>
            <p>Role suggestions, missing skills, career path planning, salary estimates, and portal help.</p>
          </article>
        </div>
      </section>

      <section className="panel assistant-chat-panel">
        <div className="panel-header panel-header--compact">
          <div>
            <h2>Jobie Career AI</h2>
            <p>Live help for candidate analysis, job-fit review, career planning, salary guidance, and portal support.</p>
          </div>

          <div className="assistant-header-actions">
            <div className="assistant-status">
              <span className={`assistant-status__dot ${isSending ? "is-busy" : ""}`} />
              <span>
                {assistantPhase === "waiting"
                  ? "Analyzing profile, skills, and role context..."
                  : assistantPhase === "typing"
                    ? "Responding live..."
                    : "Ready for career and portal questions"}
              </span>
            </div>

            <button
              className="outline-action assistant-reset"
              disabled={isSending}
              onClick={handleResetConversation}
              type="button"
            >
              <FiRefreshCw />
              Reset chat
            </button>
          </div>
        </div>

        <div className={`assistant-note assistant-note--${assistantNote.tone}`}>
          <span>{assistantNote.text}</span>
        </div>

        <div className="assistant-chat-stream">
          {messages.map((message) => (
            <article
              className={`assistant-bubble assistant-bubble--${message.sender}`}
              key={message.id}
            >
              <span className="assistant-bubble__label">
                {message.sender === "user" ? "You" : "AI Guide"}
              </span>
              <p>{message.text}</p>

              {message.sender === "bot" && message.suggestions.length ? (
                <div className="assistant-bubble__suggestions">
                  {message.suggestions.map((suggestion) => (
                    <button
                      className="assistant-suggestion"
                      disabled={isSending}
                      key={`${message.id}-${suggestion}`}
                      onClick={() => sendMessage(suggestion)}
                      type="button"
                    >
                      <FiMessageCircle />
                      {suggestion}
                    </button>
                  ))}
                </div>
              ) : null}
            </article>
          ))}

          {assistantPhase === "waiting" ? (
            <article className="assistant-bubble assistant-bubble--bot assistant-bubble--typing">
              <span className="assistant-bubble__label">AI Guide</span>
              <p>Reading the candidate details and preparing the strongest next-step guidance...</p>
            </article>
          ) : null}

          <div ref={messagesEndRef} />
        </div>

        <form className="assistant-compose" onSubmit={handleSubmit}>
          <div className="assistant-compose__field">
            <textarea
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleComposerKeyDown}
              placeholder={
                "Candidate: 2-year React developer focused on dashboards and responsive UI\nCandidate Skills: React, JavaScript, CSS\nJob Requirements: React, TypeScript, Accessibility\nExperience: 2 years\nLocation: Bengaluru, India"
              }
              rows={5}
              value={input}
            />
            <p className="assistant-compose__hint">Press Enter to send. Use Shift+Enter for a new line.</p>
          </div>
          <button className="primary-button" disabled={isSending || !input.trim()} type="submit">
            <FiSend />
            Send
          </button>
        </form>
      </section>
    </div>
  );
}

export default AIChatbot;
