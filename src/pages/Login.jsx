import { useState } from "react"
import { supabase } from "../lib/supabase"
import { Link } from "react-router-dom"

export default function Login() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const login = async () => {
    if (!email || !password) { setError("Please fill in all fields"); return }
    setLoading(true); setError("")
    const { error: e } = await supabase.auth.signInWithPassword({ email, password })
    if (e) { setError(e.message); setLoading(false) }
  }

  return (
    <div style={{
      minHeight: "100dvh", background: "#0f1a13",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "'DM Sans','Segoe UI',sans-serif", padding: 16
    }}>
      <div style={{
        width: "100%", maxWidth: 380,
        background: "#141f17", borderRadius: 20,
        border: "1px solid #243028", padding: "36px 28px",
        boxShadow: "0 24px 60px rgba(0,0,0,0.5)"
      }}>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ fontSize: 38, marginBottom: 6 }}>🌿</div>
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: "#3ecf6e", letterSpacing: "-0.02em" }}>Leafy</h1>
          <p style={{ margin: "6px 0 0", color: "#7a9e85", fontSize: 14 }}>Sign in to continue</p>
        </div>

        {error && (
          <div style={{ background: "#e0525220", border: "1px solid #e0525240",
            borderRadius: 10, padding: "10px 14px", color: "#e05252",
            fontSize: 13, marginBottom: 16 }}>{error}</div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input value={email} onChange={e => setEmail(e.target.value)}
            placeholder="Email address" type="email"
            onKeyDown={e => e.key === "Enter" && login()}
            style={inputSt()} />
          <input value={password} onChange={e => setPassword(e.target.value)}
            placeholder="Password" type="password"
            onKeyDown={e => e.key === "Enter" && login()}
            style={inputSt()} />
          <button onClick={login} disabled={loading}
            style={{
              background: "#3ecf6e", border: "none", borderRadius: 10,
              padding: "13px 20px", color: "#0f1a13", fontWeight: 800,
              fontSize: 15, cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.7 : 1, fontFamily: "inherit", marginTop: 4
            }}>
            {loading ? "Signing in…" : "Sign In"}
          </button>
        </div>

        <p style={{ textAlign: "center", color: "#7a9e85", fontSize: 13, marginTop: 20 }}>
          Don't have an account?{" "}
          <Link to="/signup" style={{ color: "#3ecf6e", fontWeight: 700, textDecoration: "none" }}>
            Sign up
          </Link>
        </p>
      </div>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600;700;800&display=swap'); *{box-sizing:border-box} body,html{margin:0}`}</style>
    </div>
  )
}

function inputSt() {
  return {
    background: "#1a2b1e", border: "1px solid #243028",
    borderRadius: 10, padding: "12px 14px", color: "#e8f5ec",
    fontSize: 14, outline: "none", fontFamily: "inherit", width: "100%"
  }
}
