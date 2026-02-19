import React, { useState } from "react";
import { 
  Box, 
  Button, 
  Card, 
  CardContent, 
  Typography, 
  CircularProgress, 
  LinearProgress,
  Alert,
  Paper,
  Avatar,
  Chip,
  Grid,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText
} from "@mui/material";
import { 
  Insights, 
  Assessment, 
  CheckCircle, 
  TrendingUp,
  School,
  Psychology,
  Star,
  Refresh
} from "@mui/icons-material";
import { useInterview } from "../state/InterviewContext";

export default function ResultsPage() {
  const { questions, answers, feedback, setFeedback, selectedSkill, user } = useInterview();
  const [idealAnswers, setIdealAnswers] = useState([]);
  const [loading, setLoading] = useState(false);

  const evaluateAnswers = async () => {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:5000/evaluate_answers", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          'X-User-ID': user?.id || '',
          'X-User-Role': user?.role || '',
          'Authorization': `Bearer ${user?.id || ''}`
        },
        body: JSON.stringify({ questions, answers, skill: selectedSkill })
      });
      const data = await res.json();
      setFeedback(data.feedback || "");
      setIdealAnswers(Array.isArray(data.ideal_answers) ? data.ideal_answers : []);
    } finally {
      setLoading(false);
    }
  };

  const completedAnswers = answers.filter(a => a.trim()).length;
  const progressPercentage = questions.length > 0 ? (completedAnswers / questions.length) * 100 : 0;

  return (
    <Box>
      {/* Header Section */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
            <Avatar sx={{ bgcolor: 'primary.main', width: 60, height: 60 }}>
              <Insights sx={{ fontSize: 30 }} />
            </Avatar>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 700 }}>
                Results & Feedback
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Get detailed feedback on your interview performance
              </Typography>
            </Box>
          </Box>

          {questions.length === 0 ? (
            <Alert severity="info" sx={{ mb: 2 }}>
              Please complete the interview questions first to see your results.
            </Alert>
          ) : (
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
              <Button 
                onClick={evaluateAnswers} 
                disabled={loading || completedAnswers === 0} 
                variant="contained" 
                size="large"
                startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <Assessment />}
                sx={{ minWidth: 200 }}
              >
                {loading ? "Evaluating..." : "Evaluate Answers"}
              </Button>
              <Chip 
                label={`${completedAnswers}/${questions.length} answered`}
                color={completedAnswers === questions.length ? 'success' : 'primary'}
                variant="outlined"
              />
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Progress Overview */}
      {questions.length > 0 && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <TrendingUp color="primary" />
              Interview Progress
            </Typography>
            <Box sx={{ mb: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  Completion Rate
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
            
            <Grid container spacing={2}>
              <Grid item xs={12} md={4}>
                <Box sx={{ textAlign: 'center', p: 2 }}>
                  <Typography variant="h4" color="primary" sx={{ fontWeight: 700 }}>
                    {questions.length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Questions
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} md={4}>
                <Box sx={{ textAlign: 'center', p: 2 }}>
                  <Typography variant="h4" color="success" sx={{ fontWeight: 700 }}>
                    {completedAnswers}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Answers Provided
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} md={4}>
                <Box sx={{ textAlign: 'center', p: 2 }}>
                  <Typography variant="h4" color="info" sx={{ fontWeight: 700 }}>
                    {selectedSkill || 'N/A'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Skill Tested
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Ideal Answers & Feedback Section */}
      {(idealAnswers.length > 0 || feedback) && (
        <Card>
          <CardContent sx={{ p: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
              <Avatar sx={{ bgcolor: 'primary.main' }}>
                <Psychology />
              </Avatar>
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  Model Answers & Feedback
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Review ideal answers and compare with your responses
                </Typography>
              </Box>
            </Box>

            {idealAnswers.length > 0 && (
            <Paper sx={{ 
              p: 3, 
              backgroundColor: 'background.paper',
              border: 1,
              borderColor: 'divider',
              borderRadius: 2,
              boxShadow: 1
            }}>
              <Typography variant="h6" gutterBottom>Ideal Answers</Typography>
              <Divider sx={{ mb: 2 }} />
              {questions.map((q, idx) => (
                <Box key={idx} sx={{ mb: 2 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    Q{idx + 1}: {q}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    Your Answer: {answers[idx] || '—'}
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 0.5 }}>
                    Ideal Answer: {idealAnswers[idx] || 'N/A'}
                  </Typography>
                  <Divider sx={{ mt: 1 }} />
                </Box>
              ))}
            </Paper>
            )}

            {feedback && (
            <Paper sx={{ 
              p: 3, 
              backgroundColor: 'background.paper',
              border: 1,
              borderColor: 'divider',
              borderRadius: 2,
              boxShadow: 1,
              mt: 3
            }}>
              <Typography variant="h6" gutterBottom>Evaluator Feedback</Typography>
              <Divider sx={{ mb: 2 }} />
              <Box sx={{
                backgroundColor: "grey.50",
                p: 3,
                borderRadius: 2,
                border: 1,
                borderColor: "grey.200",
                maxHeight: "60vh",
                overflowY: "auto",
                "& pre": {
                  margin: 0,
                  fontFamily: "monospace",
                  fontSize: "0.9rem",
                  lineHeight: 1.6,
                  color: "text.primary",
                  whiteSpace: "pre-wrap",
                  wordWrap: "break-word"
                }
              }}>
                <pre>{feedback}</pre>
              </Box>
            </Paper>
            )}

            <Box sx={{ mt: 3, textAlign: 'center' }}>
              <Button 
                variant="outlined" 
                startIcon={<Refresh />}
                onClick={() => setFeedback("")}
                sx={{ mr: 2 }}
              >
                Clear Feedback
              </Button>
              <Button 
                variant="contained" 
                startIcon={<School />}
                onClick={() => window.location.href = '/questions'}
              >
                Practice More
              </Button>
            </Box>
          </CardContent>
        </Card>
      )}

      {/* Tips Section */}
      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            💡 Tips for Better Performance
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
                  📝 Structure Your Answer
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Use the STAR method: Situation, Task, Action, Result.
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} md={4}>
              <Box sx={{ textAlign: 'center', p: 2 }}>
                <Typography variant="h6" color="primary" gutterBottom>
                  🔄 Practice Regularly
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Regular practice helps improve your interview skills over time.
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    </Box>
  );
}


