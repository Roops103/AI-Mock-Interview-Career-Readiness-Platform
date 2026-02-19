import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  MenuItem,
  TextField,
  Typography,
  Alert,
  Paper,
  Avatar,
  Chip,
  Divider,
  Grid,
  LinearProgress
} from "@mui/material";
import { 
  QuestionAnswer, 
  Mic, 
  MicOff, 
  PlayArrow, 
  Pause,
  School,
  CheckCircle,
  Pending
} from "@mui/icons-material";
import { useInterview } from "../state/InterviewContext";

function VoiceAnswer({ value, onChange }) {
  const [listening, setListening] = useState(false);
  const [recognition, setRecognition] = useState(null);

  useEffect(() => {
    if (!("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) {
      setRecognition(null);
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recog = new SpeechRecognition();
    recog.continuous = false;
    recog.interimResults = false;
    recog.lang = "en-US";
    recog.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      onChange(value + (value.length > 0 ? " " : "") + transcript);
    };
    recog.onend = () => setListening(false);
    setRecognition(recog);
    return () => { try { recog.abort(); } catch { /* noop */ } };
  }, [value, onChange]);

  const toggleListening = () => {
    if (!recognition) return;
    if (listening) {
      recognition.stop();
      setListening(false);
    } else {
      recognition.start();
      setListening(true);
    }
  };

  return (
    <Box sx={{ mt: 2 }}>
      <TextField
        fullWidth
        multiline
        rows={4}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Type your answer here or use voice input..."
        variant="outlined"
        sx={{
          '& .MuiOutlinedInput-root': {
            borderRadius: 2,
          }
        }}
      />
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
        <Button
          variant={listening ? "contained" : "outlined"}
          color={listening ? "error" : "primary"}
          onClick={toggleListening}
          disabled={!recognition}
          startIcon={listening ? <MicOff /> : <Mic />}
          sx={{ borderRadius: 2 }}
        >
          {listening ? "Stop Recording" : "Voice Input"}
        </Button>
      </Box>
    </Box>
  );
}

export default function QuestionsPage() {
  const { skills, selectedSkill, setSelectedSkill, questions, setQuestions, answers, setAnswers, setFeedback } = useInterview();
  const [loading, setLoading] = useState(false);
  const [questionType, setQuestionType] = useState("technical");
  const [timeLimit, setTimeLimit] = useState(null); // seconds from backend
  const [remainingGlobal, setRemainingGlobal] = useState(null);
  const [warnThreshold, setWarnThreshold] = useState(30);
  const [autoLock, setAutoLock] = useState(true);
  const [started, setStarted] = useState(false);

  const playQuestion = text => {
    const utterance = new window.SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(utterance);
  };

  const generateQuestions = async () => {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:5000/generate_questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skill: selectedSkill, question_type: questionType })
      });
      const data = await res.json();
      setQuestions(data.questions || []);
      setAnswers(Array((data.questions || []).length).fill(""));
      setFeedback("");
      const parsed = Number(data.time_limit_seconds);
      const tl = Number.isFinite(parsed) && parsed > 0 ? parsed : 300; // fallback 5m
      setTimeLimit(tl);
      setWarnThreshold(Number.isFinite(Number(data.warn_threshold_seconds)) ? Number(data.warn_threshold_seconds) : 30);
      setAutoLock(Boolean(data.auto_lock_on_timeout));
      setRemainingGlobal(tl); // show timer immediately
      setStarted(false); // only start when user clicks
    } finally {
      setLoading(false);
    }
  };
  // Global countdown for all answers
  useEffect(() => {
    if (!timeLimit || !started) return;
    const interval = setInterval(() => {
      setRemainingGlobal((prev) => {
        if (typeof prev !== "number") return prev;
        if (prev <= 0) return 0;
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLimit, started]);

  // Persist timer to localStorage and restore on load
  useEffect(() => {
    const key = `interview_timer_${selectedSkill || 'general'}`;
    if (started && typeof remainingGlobal === 'number') {
      localStorage.setItem(key, JSON.stringify({ remaining: remainingGlobal, ts: Date.now(), duration: timeLimit }));
    }
  }, [remainingGlobal, started, selectedSkill, timeLimit]);

  useEffect(() => {
    const key = `interview_timer_${selectedSkill || 'general'}`;
    const saved = localStorage.getItem(key);
    if (saved) {
      try {
        const { remaining, ts, duration } = JSON.parse(saved);
        if (Number.isFinite(remaining) && Number.isFinite(ts) && Number.isFinite(duration)) {
          const elapsed = Math.floor((Date.now() - ts) / 1000);
          const restored = Math.max(0, remaining - elapsed);
          setTimeLimit(duration);
          setRemainingGlobal(restored);
          setStarted(true);
        }
      } catch {}
    }
  }, []);

  const startInterview = () => {
    if (!timeLimit) return;
    setStarted(true);
    setRemainingGlobal(timeLimit);
  };

  const handleAnswerChange = (index, value) => {
    if (autoLock && started && typeof remainingGlobal === 'number' && remainingGlobal <= 0) {
      return; // locked
    }
    const newAnswers = [...answers];
    newAnswers[index] = value;
    setAnswers(newAnswers);
  };

  const completedAnswers = answers.filter(a => a.trim()).length;
  const progressPercentage = questions.length > 0 ? (completedAnswers / questions.length) * 100 : 0;
  const isLocked = autoLock && started && typeof remainingGlobal === 'number' && remainingGlobal <= 0;

  return (
    <Box>
      {(typeof timeLimit === 'number') && (
        <Box sx={{ position: 'fixed', top: 12, right: 12, zIndex: 1200 }}>
          <Chip
            aria-label="interview-timer-global"
            color={(started && (remainingGlobal ?? timeLimit) <= warnThreshold) ? 'error' : 'warning'}
            variant="filled"
            sx={{
              fontWeight: 700,
              '& .MuiChip-label': { fontSize: '1.05rem', px: 1.75, py: 0.6 },
              boxShadow: 3,
              border: 1,
              borderColor: 'divider'
            }}
            label={`${Math.floor(((started ? (remainingGlobal ?? timeLimit) : timeLimit) / 60)).toString().padStart(2, '0')}:${(((started ? (remainingGlobal ?? timeLimit) : timeLimit) % 60)).toString().padStart(2, '0')}`}
          />
        </Box>
      )}
      {/* Header Section */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3, position: 'relative' }}>
            <Avatar sx={{ bgcolor: 'primary.main', width: 60, height: 60 }}>
              <QuestionAnswer sx={{ fontSize: 30 }} />
            </Avatar>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 700 }}>
                Generate Interview Questions
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Select a skill and generate personalized interview questions
              </Typography>
            </Box>
            {(typeof timeLimit === 'number') && (
              <Box sx={{ position: 'absolute', top: 8, right: 8, zIndex: 2 }}>
                <Chip
                  aria-label="interview-timer"
                  color={(started && (remainingGlobal ?? timeLimit) <= warnThreshold) ? 'error' : 'warning'}
                  variant="filled"
                  sx={{
                    fontWeight: 700,
                    '& .MuiChip-label': { fontSize: '1rem', px: 1.5, py: 0.5 },
                    boxShadow: 2,
                    border: 1,
                    borderColor: 'divider'
                  }}
                  label={`${Math.floor(((started ? (remainingGlobal ?? timeLimit) : timeLimit) / 60)).toString().padStart(2, '0')}:${(((started ? (remainingGlobal ?? timeLimit) : timeLimit) % 60)).toString().padStart(2, '0')}`}
                />
              </Box>
            )}
          </Box>

          {skills.length === 0 ? (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Please upload a resume first to detect skills.
            </Alert>
          ) : (
            <Box sx={{ display: "flex", gap: 2, alignItems: "center", flexWrap: 'wrap' }}>
              <TextField
                select
                label="Select Skill"
                value={selectedSkill}
                onChange={(e) => setSelectedSkill(e.target.value)}
                sx={{ minWidth: 250 }}
              >
                {skills.map((skill) => (
                  <MenuItem key={skill} value={skill}>
                    {skill}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Question Type"
                value={questionType}
                onChange={(e) => setQuestionType(e.target.value)}
                sx={{ minWidth: 200 }}
              >
                <MenuItem value="technical">Technical (based on selected skill)</MenuItem>
                <MenuItem value="behavioral">Behavioral (real-life scenarios)</MenuItem>
              </TextField>
              <Button
                onClick={generateQuestions}
                disabled={!selectedSkill || loading}
                variant="contained"
                size="large"
                startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <QuestionAnswer />}
                sx={{ minWidth: 200 }}
              >
                {loading ? "Generating..." : "Generate Questions"}
              </Button>
              {questions.length > 0 && (
                <Button
                  onClick={startInterview}
                  disabled={started}
                  variant="outlined"
                  size="large"
                  sx={{ minWidth: 180 }}
                >
                  {started ? "Interview Started" : "Start Interview"}
                </Button>
              )}
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Questions Section */}
      {questions.length > 0 && (
        <Card>
          <CardContent sx={{ p: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
              <Avatar sx={{ bgcolor: 'primary.main' }}>
                <School />
              </Avatar>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  Questions for {selectedSkill}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Answer each question using text or voice input{isLocked ? ' (locked - time up)' : ''}
                </Typography>
              </Box>
              <Chip 
                label={`${completedAnswers}/${questions.length} answered`}
                color={completedAnswers === questions.length ? 'success' : 'primary'}
                variant="outlined"
              />
              
            </Box>

            {/* Progress Bar */}
            <Box sx={{ mb: 4 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  Progress
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {Math.round(progressPercentage)}%
                </Typography>
              </Box>
              <LinearProgress 
                variant="determinate" 
                value={progressPercentage} 
                sx={{ height: 8, borderRadius: 4 }}
              />
            </Box>

            {/* Questions List */}
            <Box>
              {questions.map((q, idx) => (
                <Paper 
                  key={idx} 
                  sx={{ 
                    p: 3, 
                    mb: 3, 
                    border: 1, 
                    borderColor: 'divider',
                    borderRadius: 2,
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      boxShadow: 2,
                    }
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, mb: 2 }}>
                    <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32, mt: 0.5 }}>
                      {idx + 1}
                    </Avatar>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                        {q}
                      </Typography>
                      <Button
                        onClick={() => playQuestion(q)}
                        startIcon={<PlayArrow />}
                        size="small"
                        variant="outlined"
                        sx={{ borderRadius: 2 }}
                        disabled={isLocked}
                      >
                        Listen to Question
                      </Button>
                    </Box>
                    {answers[idx]?.trim() && (
                      <Chip 
                        icon={<CheckCircle />}
                        label="Answered" 
                        color="success" 
                        size="small"
                      />
                    )}
                  </Box>
                  
                  <VoiceAnswer
                    value={answers[idx] || ""}
                    onChange={(val) => handleAnswerChange(idx, val)}
                    disabled={isLocked}
                  />
                </Paper>
              ))}
            </Box>

            {/* Completion Message */}
            {completedAnswers === questions.length && questions.length > 0 && (
              <Alert severity="success" sx={{ mt: 3 }}>
                🎉 Great job! You've answered all questions. Go to the Results page to get your feedback.
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* Tips Section */}
      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            💡 Tips for Better Answers
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} md={4}>
              <Box sx={{ textAlign: 'center', p: 2 }}>
                <Typography variant="h6" color="primary" gutterBottom>
                  🎯 Be Specific
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Provide concrete examples and specific details from your experience.
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} md={4}>
              <Box sx={{ textAlign: 'center', p: 2 }}>
                <Typography variant="h6" color="primary" gutterBottom>
                  🗣️ Use Voice Input
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Try the voice input feature for more natural, conversational answers.
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} md={4}>
              <Box sx={{ textAlign: 'center', p: 2 }}>
                <Typography variant="h6" color="primary" gutterBottom>
                  📝 Structure Your Answer
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Use the STAR method: Situation, Task, Action, Result.
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    </Box>
  );
}