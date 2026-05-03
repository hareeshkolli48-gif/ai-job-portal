import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  FiArrowRight,
  FiCheckCircle,
  FiLock,
  FiUser,
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";

const AUTH_BADGES = [
  "Username sign-in",
  "Password protected",
  "Protected dashboard routes",
];

const AUTH_STATS = [
  { value: "24k", label: "applications tracked" },
  { value: "180+", label: "companies monitored" },
  { value: "98%", label: "team satisfaction" },
];

const EMPTY_SIGN_IN_VALUES = {
  username: "",
  password: "",
};

const EMPTY_SIGN_UP_VALUES = {
  username: "",
  password: "",
  confirmPassword: "",
};

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, signUp } = useAuth();
  const isSignUpRoute = location.pathname === "/signup";
  const signInUsernameRef = useRef(null);
  const signInPasswordRef = useRef(null);
  const [signInValues, setSignInValues] = useState(EMPTY_SIGN_IN_VALUES);
  const [signUpValues, setSignUpValues] = useState(EMPTY_SIGN_UP_VALUES);
  const [signInError, setSignInError] = useState("");
  const [signUpError, setSignUpError] = useState("");
  const [signInMessage, setSignInMessage] = useState("");

  const nextPath = location.state?.from?.pathname || "/dashboard";

  useEffect(() => {
    setSignInError("");
    setSignUpError("");
    setSignInValues(EMPTY_SIGN_IN_VALUES);
    setSignUpValues(EMPTY_SIGN_UP_VALUES);
  }, [location.pathname]);

  useEffect(() => {
    if (isSignUpRoute) {
      return undefined;
    }

    const clearSavedCredentials = () => {
      setSignInValues(EMPTY_SIGN_IN_VALUES);

      if (signInUsernameRef.current) {
        signInUsernameRef.current.value = "";
      }

      if (signInPasswordRef.current) {
        signInPasswordRef.current.value = "";
      }
    };

    clearSavedCredentials();
    const timer = window.setTimeout(clearSavedCredentials, 250);

    return () => {
      window.clearTimeout(timer);
    };
  }, [isSignUpRoute]);

  const handleSignInChange = (event) => {
    const { name, value } = event.target;

    setSignInError("");
    setSignInMessage("");

    setSignInValues((currentValues) => ({
      ...currentValues,
      [name]: value,
    }));
  };

  const handleSignUpChange = (event) => {
    const { name, value } = event.target;

    setSignUpError("");
    setSignInMessage("");

    setSignUpValues((currentValues) => ({
      ...currentValues,
      [name]: value,
    }));
  };

  const switchMode = (mode) => {
    navigate(mode === "signup" ? "/signup" : "/signin", {
      replace: true,
      state: location.state,
    });
  };

  const handleSignInSubmit = (event) => {
    event.preventDefault();

    try {
      signIn(signInValues);
      navigate(nextPath, { replace: true });
    } catch (error) {
      setSignInError(error.message);
    }
  };

  const handleSignUpSubmit = (event) => {
    event.preventDefault();

    if (signUpValues.password !== signUpValues.confirmPassword) {
      setSignUpError("Your passwords need to match.");
      return;
    }

    if (signUpValues.password.length < 6) {
      setSignUpError("Choose a password with at least 6 characters.");
      return;
    }

    try {
      signUp(signUpValues);

      setSignInValues(EMPTY_SIGN_IN_VALUES);
      setSignUpValues(EMPTY_SIGN_UP_VALUES);
      setSignInMessage("Account created. Sign in with your new username and password.");
      navigate("/signin", { replace: true });
    } catch (error) {
      setSignUpError(error.message);
    }
  };

  return (
    <div className="auth-slider-shell">
      <div className={`auth-slider ${isSignUpRoute ? "is-signup" : ""}`}>
        <section className="auth-slider__main">
          <div className="auth-slider__topbar">
            <div className="auth-slider__brand">
              <div className="brand-mark">J</div>
              <div className="auth-slider__brand-copy">
                <p>AI Job Portal</p>
                <strong>Jobie</strong>
              </div>
            </div>

            <div className="auth-mode-tabs" role="tablist" aria-label="Choose authentication mode">
              <button
                aria-selected={!isSignUpRoute}
                className={`auth-mode-tabs__button ${!isSignUpRoute ? "is-active" : ""}`}
                onClick={() => switchMode("signin")}
                role="tab"
                type="button"
              >
                Sign in
              </button>
              <button
                aria-selected={isSignUpRoute}
                className={`auth-mode-tabs__button ${isSignUpRoute ? "is-active" : ""}`}
                onClick={() => switchMode("signup")}
                role="tab"
                type="button"
              >
                Sign up
              </button>
            </div>
          </div>

          <div className="auth-slider__viewport">
            <div className="auth-slider__track">
              <section
                aria-hidden={isSignUpRoute}
                className={`auth-slider__pane ${!isSignUpRoute ? "is-active" : ""}`}
              >
                <div className="auth-slider__panel">
                  <div className="auth-card__header">
                    <span className="auth-chip auth-chip--light">Welcome back</span>
                    <h2>Sign in to your workspace</h2>
                    <p>Enter the username and password you created for this portal.</p>
                  </div>

                  <form autoComplete="off" className="auth-form" onSubmit={handleSignInSubmit}>
                    <label className="auth-input">
                      <span>Username</span>
                      <div className="auth-input__field">
                        <FiUser />
                        <input
                          autoComplete="off"
                          disabled={isSignUpRoute}
                          name="username"
                          onChange={handleSignInChange}
                          placeholder="Enter username"
                          ref={signInUsernameRef}
                          required
                          type="text"
                          value={signInValues.username}
                        />
                      </div>
                    </label>

                    <label className="auth-input">
                      <span>Password</span>
                      <div className="auth-input__field">
                        <FiLock />
                        <input
                          autoComplete="new-password"
                          disabled={isSignUpRoute}
                          name="password"
                          onChange={handleSignInChange}
                          placeholder="Enter your password"
                          ref={signInPasswordRef}
                          required
                          type="password"
                          value={signInValues.password}
                        />
                      </div>
                    </label>

                    {signInError ? <p className="auth-error">{signInError}</p> : null}
                    {signInMessage ? <p className="success-note">{signInMessage}</p> : null}

                    <button className="auth-submit" disabled={isSignUpRoute} type="submit">
                      Continue to dashboard
                      <FiArrowRight />
                    </button>
                  </form>

                  <p className="auth-footer">
                    New here?
                    <button className="auth-inline-button" onClick={() => switchMode("signup")} type="button">
                      Create an account
                    </button>
                  </p>
                </div>
              </section>

              <section
                aria-hidden={!isSignUpRoute}
                className={`auth-slider__pane ${isSignUpRoute ? "is-active" : ""}`}
              >
                <div className="auth-slider__panel">
                  <div className="auth-card__header">
                    <span className="auth-chip auth-chip--light">New account</span>
                    <h2>Create your portal access</h2>
                    <p>Create a username and password, then use them whenever you sign in.</p>
                  </div>

                  <form autoComplete="off" className="auth-form" onSubmit={handleSignUpSubmit}>
                    <label className="auth-input">
                      <span>Username</span>
                      <div className="auth-input__field">
                        <FiUser />
                        <input
                          autoComplete="off"
                          disabled={!isSignUpRoute}
                          name="username"
                          onChange={handleSignUpChange}
                          placeholder="Create username"
                          required
                          type="text"
                          value={signUpValues.username}
                        />
                      </div>
                    </label>

                    <div className="auth-form__grid">
                      <label className="auth-input">
                        <span>New password</span>
                        <div className="auth-input__field">
                          <FiLock />
                          <input
                            autoComplete="new-password"
                            disabled={!isSignUpRoute}
                            name="password"
                            onChange={handleSignUpChange}
                            placeholder="Create a password"
                            required
                            type="password"
                            value={signUpValues.password}
                          />
                        </div>
                      </label>

                      <label className="auth-input">
                        <span>Confirm password</span>
                        <div className="auth-input__field">
                          <FiLock />
                          <input
                            autoComplete="new-password"
                            disabled={!isSignUpRoute}
                            name="confirmPassword"
                            onChange={handleSignUpChange}
                            placeholder="Repeat password"
                            required
                            type="password"
                            value={signUpValues.confirmPassword}
                          />
                        </div>
                      </label>
                    </div>

                    {signUpError ? <p className="auth-error">{signUpError}</p> : null}

                    <button className="auth-submit" disabled={!isSignUpRoute} type="submit">
                      Create account
                      <FiArrowRight />
                    </button>
                  </form>

                  <p className="auth-footer">
                    Already have an account?
                    <button className="auth-inline-button" onClick={() => switchMode("signin")} type="button">
                      Go to sign in
                    </button>
                  </p>
                </div>
              </section>
            </div>
          </div>
        </section>

        <aside className="auth-slider__aside">
          <div className="auth-slider__glow auth-slider__glow--one" />
          <div className="auth-slider__glow auth-slider__glow--two" />

          <div className="auth-slider__aside-content">
            <span className="auth-chip">Portal access</span>
            <h1>
              {isSignUpRoute
                ? "Create a secure portal account"
                : "Sign in with your username"}
            </h1>
            <p>
              Local accounts now use only a username and password for sign-in.
            </p>

            <div className="auth-slider__badge-row">
              {AUTH_BADGES.map((badge) => (
                <div className="auth-slider__badge" key={badge}>
                  <FiCheckCircle />
                  <span>{badge}</span>
                </div>
              ))}
            </div>

            <div className="auth-slider__stats">
              {AUTH_STATS.map((stat) => (
                <div className="auth-slider__stat" key={stat.label}>
                  <strong>{stat.value}</strong>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>

          </div>
        </aside>
      </div>
    </div>
  );
}

export default Login;
