import { act } from "react";
import ReactDOMClient from "react-dom/client";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { WorkspaceProvider } from "./context/WorkspaceContext";

const SESSION_STORAGE_KEY = "jobie-session-v1";

let container;
let root;

function renderApp() {
  act(() => {
    root = ReactDOMClient.createRoot(container);
    root.render(
      <AuthProvider>
        <WorkspaceProvider>
          <App />
        </WorkspaceProvider>
      </AuthProvider>
    );
  });
}

function setSignedInSession() {
  window.localStorage.setItem(
    SESSION_STORAGE_KEY,
    JSON.stringify({
      name: "Alex Morgan",
      username: "alexmorgan",
      email: "alex@example.com",
      title: "Product Designer",
      location: "Remote",
      company: "Jobie",
    })
  );
}

function changeInput(input, value) {
  const valueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;

  act(() => {
    valueSetter.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

function getEnabledField(name) {
  return Array.from(container.querySelectorAll(`input[name="${name}"]`)).find(
    (input) => !input.disabled
  );
}

function submitEnabledForm() {
  const submitButton = Array.from(container.querySelectorAll('button[type="submit"]')).find(
    (button) => !button.disabled
  );

  act(() => {
    submitButton.closest("form").dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true })
    );
  });
}

beforeEach(() => {
  window.localStorage.clear();
  container = document.createElement("div");
  document.body.appendChild(container);
});

afterEach(() => {
  if (root) {
    act(() => {
      root.unmount();
    });
  }

  container.remove();
  container = null;
  root = null;
});

test("renders sign in screen by default", () => {
  window.history.pushState({}, "Test page", "/");

  renderApp();

  expect(container.textContent).toContain("Sign in");
  expect(container.textContent).toContain("Username");
  expect(container.textContent).not.toContain("Username or email");
  expect(container.textContent).not.toContain("Forgot password");
  expect(container.textContent).not.toContain("Gmail");
  expect(container.textContent).not.toContain("Demo account");
  expect(container.textContent).not.toContain("jobie123");
});

test("renders username-only sign up form", () => {
  window.history.pushState({}, "Sign up page", "/signup");

  renderApp();

  expect(container.textContent).toContain("Create account");
  expect(container.textContent).toContain("Username");
  expect(container.textContent).toContain("New password");
  expect(container.textContent).toContain("Confirm password");
  expect(container.textContent).not.toContain("Email");
  expect(container.textContent).not.toContain("Gmail");
});

test("creates account first, then requires sign in before dashboard", async () => {
  window.history.pushState({}, "Sign up page", "/signup");

  renderApp();

  changeInput(getEnabledField("username"), "newuser");
  changeInput(getEnabledField("password"), "secret123");
  changeInput(getEnabledField("confirmPassword"), "secret123");
  submitEnabledForm();

  await act(async () => {
    await Promise.resolve();
  });

  expect(window.location.pathname).toBe("/signin");
  expect(container.textContent).toContain("Account created");
  expect(container.textContent).not.toContain("Dashboard");
  expect(getEnabledField("username").value).toBe("");

  changeInput(getEnabledField("username"), "newuser");
  changeInput(getEnabledField("password"), "secret123");
  submitEnabledForm();

  await act(async () => {
    await Promise.resolve();
  });

  expect(window.location.pathname).toBe("/dashboard");
  expect(container.textContent).toContain("Dashboard");
});

test("redirects the removed statistics route to the dashboard for signed-in users", async () => {
  setSignedInSession();
  window.history.pushState({}, "Removed route", "/statistics");

  renderApp();

  await act(async () => {
    await Promise.resolve();
  });

  expect(window.location.pathname).toBe("/dashboard");
  expect(container.textContent).toContain("Dashboard");

  const linkLabels = Array.from(container.querySelectorAll("a")).map((link) =>
    link.textContent?.replace(/\s+/g, " ").trim()
  );

  expect(linkLabels).not.toContain("Statistics");
});

test("removes the news route and sidebar link", async () => {
  setSignedInSession();
  window.history.pushState({}, "Removed news route", "/news");

  renderApp();

  await act(async () => {
    await Promise.resolve();
  });

  expect(window.location.pathname).toBe("/dashboard");

  const linkLabels = Array.from(container.querySelectorAll("a")).map((link) =>
    link.textContent?.replace(/\s+/g, " ").trim()
  );

  expect(linkLabels).not.toContain("News");
});
