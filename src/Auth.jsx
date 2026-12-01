
import React, { useState } from "react";
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    updateProfile
} from "firebase/auth";

import { auth } from "./firebase";

function Auth({ onClose }) {
    const [isLogin, setIsLogin] = useState(true);
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!isLogin) {
            const namePattern = /^[A-Za-zÀ-ÖØ-öø-ÿ' -]{2,50}$/;

            if (!namePattern.test(name.trim())) {
                setError("Please enter a valid name without numbers.");
                return;
            }

            if (password.length < 8) {
                setError("Password must contain at least 8 characters.");
                return;
            }

            if (!/[A-Z]/.test(password) ||
                !/[a-z]/.test(password) ||
                !/[0-9]/.test(password)) {
                setError("Password needs uppercase, lowercase and a number.");
                return;
            }

            if (password !== confirmPassword) {
                setError("Passwords do not match.");
                return;
            }
        }

        try {
            setLoading(true);

            if (isLogin) {
                await signInWithEmailAndPassword(
                    auth,
                    email.trim(),
                    password
                );
            } else {
                const result = await createUserWithEmailAndPassword(
                    auth,
                    email.trim(),
                    password
                );

                await updateProfile(result.user, {
                    displayName: name.trim()
                });
            }

            setSuccessMessage(
                isLogin
                    ? "Welcome back! You are successfully logged in."
                    : "Your account has been created successfully. Welcome!"
            );

            setTimeout(() => {
                onClose?.();
            }, 2000);
        } catch (err) {
            if (err.code === "auth/email-already-in-use") {
                setError("This email is already registered.");
            } else if (err.code === "auth/invalid-credential") {
                setError("Incorrect email or password.");
            } else if (err.code === "auth/weak-password") {
                setError("Please choose a stronger password.");
            } else if (err.code === "auth/invalid-email") {
                setError("Please enter a valid email address.");
            } else {
                setError("Something went wrong. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            {successMessage && (
                <div className="auth-success-overlay">
                    <div className="auth-success-card">
                        <div className="auth-success-icon">✓</div>
                        <p className="auth-brand">LUMIÈRE SKIN</p>
                        <h2>{isLogin ? "Welcome Back!" : "Account Created!"}</h2>
                        <p>{successMessage}</p>
                    </div>
                </div>
            )}
            <div className="auth-overlay">
                <div className="auth-card">

                    <button
                        className="auth-close"
                        onClick={onClose}
                        type="button"
                    >
                        ×
                    </button>

                    <p className="auth-brand">LUMIÈRE SKIN</p>

                    <h2>
                        {isLogin ? "Welcome Back" : "Create Account"}
                    </h2>

                    <p className="auth-subtitle">
                        {isLogin
                            ? "Sign in to continue your beauty journey."
                            : "Join us and discover your skincare ritual."}
                    </p>

                    <form onSubmit={handleSubmit}>

                        {!isLogin && (
                            <>
                                <label>Full Name</label>
                                <input
                                    type="text"
                                    placeholder="Your full name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    autoComplete="name"
                                    required
                                />
                            </>
                        )}

                        <label>Email Address</label>
                        <input
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="email"
                            required
                        />

                        <label>Password</label>

                        <div className="password-wrapper">
                            <input
                                type={showPassword ? "text" : "password"}
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete={isLogin ? "current-password" : "new-password"}
                                required
                            />

                            <button
                                type="button"
                                className="password-eye"
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword ? (
                                    <span className="eye-slash">👁</span>
                                ) : "👁"}
                            </button>
                        </div>

                        {!isLogin && (
                            <>
                                <label>Confirm Password</label>

                                <div className="password-wrapper">
                                    <input
                                        type={showConfirmPassword ? "text" : "password"}
                                        placeholder="Confirm your password"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        autoComplete="new-password"
                                        required
                                    />

                                    <button
                                        type="button"
                                        className="password-eye"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    >
                                        {showConfirmPassword ? (
                                            <span className="eye-slash">👁</span>
                                        ) : "👁"}
                                    </button>
                                </div>
                            </>
                        )}

                        {error && (
                            <p className="auth-error">{error}</p>
                        )}

                        <button
                            className="auth-submit"
                            type="submit"
                            disabled={loading}
                        >
                            {loading
                                ? "PLEASE WAIT..."
                                : isLogin
                                    ? "SIGN IN"
                                    : "CREATE ACCOUNT"}
                        </button>

                    </form>

                    <p className="auth-switch">
                        {isLogin
                            ? "Don't have an account?"
                            : "Already have an account?"}

                        <button
                            type="button"
                            onClick={() => {
                                setIsLogin(!isLogin);
                                setError("");
                            }}
                        >
                            {isLogin ? "Sign Up" : "Login"}
                        </button>
                    </p>

                </div>
            </div>
        </>
    );
}

export default Auth;
