import React, { useState } from "react";
import { Box, Button, Container, MenuItem, Paper, TextField, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useInterview } from "../state/InterviewContext";

export default function AuthPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");
  const [error, setError] = useState("");
  const { setUser } = useInterview();
  const navigate = useNavigate();

  const handleSubmit = async e => {
    e.preventDefault();
    setError("");
    const url = isRegister ? "http://localhost:5000/register" : "http://localhost:5000/login";
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, role })
    });
    const data = await res.json();
    if (data.error) setError(data.error);
    else if (data.email) {
      setUser(data);
      navigate("/");
    } else setError("Unknown error");
  };

  return (
    <Container maxWidth="sm" sx={{ mt: 8 }}>
      <Paper sx={{ p: 4 }}>
        <Typography variant="h5" gutterBottom>{isRegister ? "Register" : "Login"}</Typography>
        <Box component="form" onSubmit={handleSubmit}>
          <TextField fullWidth margin="normal" label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          <TextField fullWidth margin="normal" label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          {isRegister && (
            <TextField select fullWidth margin="normal" label="Role" value={role} onChange={e => setRole(e.target.value)}>
              <MenuItem value="user">User</MenuItem>
              <MenuItem value="admin">Admin</MenuItem>
            </TextField>
          )}
          {error && <Typography color="error" sx={{ mt: 1 }}>{error}</Typography>}
          <Box sx={{ display: "flex", gap: 2, mt: 2 }}>
            <Button type="submit" variant="contained">{isRegister ? "Register" : "Login"}</Button>
            <Button variant="text" onClick={() => { setIsRegister(v => !v); setError(""); }}>
              {isRegister ? "Switch to Login" : "Switch to Register"}
            </Button>
          </Box>
        </Box>
      </Paper>
    </Container>
  );
}


