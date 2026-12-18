/*
|--------------------------------------------------------------------------
| File        : Login.jsx
| Project     : DevPilot AI
|--------------------------------------------------------------------------
|
| Login page.
|
|--------------------------------------------------------------------------
*/

import { useState } from "react";

import { useAuth } from "../context/AuthContext.jsx";


const Login = ({ onSwitchToRegister }) => {

    const { login } = useAuth();


    /*
    |--------------------------------------------------------------------------
    | Form State
    |--------------------------------------------------------------------------
    */

    const [email, setEmail] = useState("");

    const [password, setPassword] = useState("");

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState("");

    const [showPassword, setShowPassword] = useState(false);


    /*
    |--------------------------------------------------------------------------
    | Submit Login
    |--------------------------------------------------------------------------
    */

    const handleSubmit = async (event) => {

        event.preventDefault();

        setError("");


        if (!email || !password) {

            setError(
                "Please enter your email and password."
            );

            return;
        }


        try {

            setLoading(true);

            await login({
                email,
                password,
            });

        } catch (err) {

            console.error(
                "Login failed:",
                err
            );

            setError(
                err.message ||
                "Unable to sign in."
            );

        } finally {

            setLoading(false);

        }
    };


    return (

        <section style={styles.card}>

            {/* ------------------------------------------------------
                Header
            ------------------------------------------------------ */}

            <div style={styles.cardHeader}>

                <h2 style={styles.title}>
                    Welcome back
                </h2>

                <p style={styles.subtitle}>
                    Sign in to continue building.
                </p>

            </div>


            {/* ------------------------------------------------------
                Error
            ------------------------------------------------------ */}

{error && (
    <div
        style={styles.error}
        role="alert"
        aria-live="assertive"
    >
        <span
            style={styles.errorIcon}
            aria-hidden="true"
        >
            !
        </span>

        <span>{error}</span>
    </div>
)}


            {/* ------------------------------------------------------
                Form
            ------------------------------------------------------ */}

            <form onSubmit={handleSubmit}>


                {/* Email */}

                <div style={styles.field}>

                    <label
                        htmlFor="login-email"
                        style={styles.label}
                    >
                        Email address
                    </label>

                    <div style={styles.inputWrapper}>

                        <span style={styles.inputIcon}>
                            @
                        </span>

                        <input
                            id="login-email"
                            type="email"
                            value={email}
                            onChange={(event) =>
                                setEmail(
                                    event.target.value
                                )
                            }
                            placeholder="you@example.com"
                            autoComplete="email"
                            disabled={loading}
                            style={styles.input}
                        />

                    </div>

                </div>


                {/* Password */}

                <div style={styles.field}>

                    <label
                        htmlFor="login-password"
                        style={styles.label}
                    >
                        Password
                    </label>

                    <div style={styles.inputWrapper}>

                        <span style={styles.inputIcon}>
                            •
                        </span>

                        <input
                            id="login-password"
                            type={
                                showPassword
                                    ? "text"
                                    : "password"
                            }
                            value={password}
                            onChange={(event) =>
                                setPassword(
                                    event.target.value
                                )
                            }
                            placeholder="Enter your password"
                            autoComplete="current-password"
                            disabled={loading}
                            style={styles.input}
                        />

<button
    type="button"
    onClick={() =>
        setShowPassword((value) => !value)
    }
    style={styles.passwordButton}
    aria-label={
        showPassword
            ? "Hide password"
            : "Show password"
    }
    aria-pressed={showPassword}
>
    {showPassword ? "Hide" : "Show"}
</button>

                    </div>

                </div>


                {/* --------------------------------------------------
                    Sign In
                -------------------------------------------------- */}

                <button
                    type="submit"
                    disabled={loading}
                    style={{
                        ...styles.loginButton,
                        ...(loading
                            ? styles.disabled
                            : {}),
                    }}
                >

                    {loading
                        ? "Signing in..."
                        : "Sign in  →"}

                </button>


                {/* --------------------------------------------------
                    Register
                -------------------------------------------------- */}

                <div style={styles.authSwitch}>

                    <span>
                        Don't have an account?
                    </span>

                    <button
                        type="button"
                        onClick={onSwitchToRegister}
                        style={styles.createButton}
                    >
                        Create account
                    </button>

                </div>


                {/* --------------------------------------------------
                    Security
                -------------------------------------------------- */}

                <div style={styles.security}>

                    🔒

                    <span>
                        Your session is secured with
                        JWT authentication.
                    </span>

                </div>

            </form>

        </section>
    );
};


/*
|--------------------------------------------------------------------------
| Styles
|--------------------------------------------------------------------------
*/

const styles = {

    card: {
        width: "100%",
        padding: "30px",
        boxSizing: "border-box",
        border: "1px solid #202b3e",
        borderRadius: "14px",
        background: "rgba(15, 22, 36, 0.94)",
        boxShadow:
            "0 25px 70px rgba(0, 0, 0, 0.38)",
        backdropFilter: "blur(14px)",
    },


    cardHeader: {
        marginBottom: "24px",
    },


    title: {
        margin: "0 0 7px",
        color: "#f0f4fa",
        fontSize: "21px",
        fontWeight: "750",
    },


    subtitle: {
        margin: 0,
        color: "#7d899d",
        fontSize: "12px",
    },


    error: {
        display: "flex",
        alignItems: "center",
        gap: "9px",
        padding: "10px 11px",
        marginBottom: "18px",
        border: "1px solid #5a2934",
        borderRadius: "8px",
        background: "rgba(96, 27, 42, 0.28)",
        color: "#ff9ca8",
        fontSize: "11px",
    },


    errorIcon: {
        width: "18px",
        height: "18px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: "50%",
        background: "#8e3346",
        color: "#ffffff",
        fontWeight: "800",
    },


    field: {
        marginBottom: "17px",
    },


    label: {
        display: "block",
        marginBottom: "7px",
        color: "#c4cddb",
        fontSize: "11px",
        fontWeight: "650",
    },


    inputWrapper: {
        position: "relative",
        display: "flex",
        alignItems: "center",
        width: "100%",
    },


    inputIcon: {
        position: "absolute",
        left: "13px",
        color: "#617087",
        fontSize: "12px",
        fontWeight: "700",
        zIndex: 1,
    },


    input: {
        width: "100%",
        height: "44px",
        padding: "0 45px 0 35px",
        boxSizing: "border-box",
        border: "1px solid #28364b",
        borderRadius: "8px",
        outline: "none",
        background: "#0b111d",
        color: "#edf2f8",
        fontSize: "12px",
        fontFamily:
            "Inter, Arial, Helvetica, sans-serif",
    },


    passwordButton: {
        position: "absolute",
        right: "9px",
        border: "none",
        background: "transparent",
        color: "#718098",
        cursor: "pointer",
        fontSize: "9px",
        fontWeight: "650",
    },


    loginButton: {
        width: "100%",
        height: "45px",
        marginTop: "5px",
        border: "1px solid #5b83e8",
        borderRadius: "8px",
        background:
            "linear-gradient(135deg, #4c78e8, #5b6fe1)",
        color: "#ffffff",
        cursor: "pointer",
        fontSize: "12px",
        fontWeight: "750",
        boxShadow:
            "0 8px 24px rgba(76, 120, 232, 0.18)",
    },


    disabled: {
        opacity: 0.65,
        cursor: "not-allowed",
    },


    authSwitch: {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "7px",
        marginTop: "20px",
        paddingTop: "18px",
        borderTop: "1px solid #1c2637",
        color: "#657288",
        fontSize: "10px",
    },


    createButton: {
        border: "none",
        background: "transparent",
        color: "#6f91ef",
        cursor: "pointer",
        fontSize: "10px",
        fontWeight: "700",
        padding: 0,
    },


    security: {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "7px",
        marginTop: "16px",
        color: "#657288",
        fontSize: "9px",
        textAlign: "center",
    },
};


export default Login;