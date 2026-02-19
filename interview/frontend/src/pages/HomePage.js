import React from "react";
import { 
  Box, 
  Card, 
  CardContent, 
  Typography, 
  Grid, 
  Chip, 
  LinearProgress,
  Paper,
  Avatar,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Button,
  Alert
} from "@mui/material";
import { 
  UploadFile, 
  QuestionAnswer, 
  Insights, 
  CheckCircle, 
  Pending, 
  TrendingUp,
  Person,
  Work,
  School,
  Assessment
} from "@mui/icons-material";
import { useInterview } from "../state/InterviewContext";
import { useNavigate } from "react-router-dom";

export default function HomePage() {
  const { user, skills, questions, answers, feedback } = useInterview();
  const navigate = useNavigate();

  const completedAnswers = answers.filter(a => a.trim()).length;
  const progressPercentage = questions.length > 0 ? (completedAnswers / questions.length) * 100 : 0;

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'success';
      case 'in-progress': return 'warning';
      case 'pending': return 'default';
      default: return 'default';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed': return <CheckCircle color="success" />;
      case 'in-progress': return <Pending color="warning" />;
      case 'pending': return <Pending color="disabled" />;
      default: return <Pending color="disabled" />;
    }
  };

  const steps = [
    {
      title: "Upload Resume",
      description: "Upload your resume to detect skills",
      status: skills.length > 0 ? 'completed' : 'pending',
      icon: <UploadFile />,
      path: "/upload"
    },
    {
      title: "Generate Questions",
      description: "Select a skill and generate interview questions",
      status: questions.length > 0 ? 'completed' : skills.length > 0 ? 'in-progress' : 'pending',
      icon: <QuestionAnswer />,
      path: "/questions"
    },
    {
      title: "Answer Questions",
      description: "Provide answers using voice or text",
      status: completedAnswers === questions.length && questions.length > 0 ? 'completed' : questions.length > 0 ? 'in-progress' : 'pending',
      icon: <Assessment />,
      path: "/questions"
    },
    {
      title: "View Results",
      description: "Get feedback and evaluation",
      status: feedback ? 'completed' : completedAnswers === questions.length && questions.length > 0 ? 'in-progress' : 'pending',
      icon: <Insights />,
      path: "/results"
    }
  ];

  return (
    <Box>
      {!user && (
        <Alert severity="info" sx={{ mb: 3 }}>
          Please log in to access all features.
        </Alert>
      )}

      {/* Welcome Section */}
      <Card sx={{ mb: 3, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
        <CardContent sx={{ p: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.2)', width: 60, height: 60 }}>
              <Person sx={{ fontSize: 30 }} />
            </Avatar>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                Welcome back, {user?.email?.split('@')[0] || 'User'}! 👋
              </Typography>
              <Typography variant="h6" sx={{ opacity: 0.9 }}>
                Ready to ace your next interview? Let's get started!
              </Typography>
            </Box>
          </Box>
        </CardContent>
      </Card>

      <Grid container spacing={3}>
        {/* Progress Overview */}
        <Grid item xs={12} md={8}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <TrendingUp color="primary" />
                Interview Progress
              </Typography>
              
              <Box sx={{ mb: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    Overall Progress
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

              <List>
                {steps.map((step, index) => (
                  <React.Fragment key={step.title}>
                    <ListItem 
                      sx={{ 
                        cursor: 'pointer',
                        borderRadius: 2,
                        '&:hover': {
                          backgroundColor: 'action.hover',
                        }
                      }}
                      onClick={() => navigate(step.path)}
                    >
                      <ListItemIcon>
                        {getStatusIcon(step.status)}
                      </ListItemIcon>
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                              {step.title}
                            </Typography>
                            <Chip 
                              label={step.status.replace('-', ' ')} 
                              size="small" 
                              color={getStatusColor(step.status)}
                              variant="outlined"
                            />
                          </Box>
                        }
                        secondary={step.description}
                      />
                    </ListItem>
                    {index < steps.length - 1 && <Divider variant="inset" component="li" />}
                  </React.Fragment>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Quick Stats */}
        <Grid item xs={12} md={4}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <Card sx={{ textAlign: 'center', p: 2 }}>
                <Avatar sx={{ bgcolor: 'primary.main', mx: 'auto', mb: 1, width: 50, height: 50 }}>
                  <Work />
                </Avatar>
                <Typography variant="h4" color="primary" sx={{ fontWeight: 700 }}>
                  {skills.length}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Skills Detected
                </Typography>
              </Card>
            </Grid>
            
            <Grid item xs={12}>
              <Card sx={{ textAlign: 'center', p: 2 }}>
                <Avatar sx={{ bgcolor: 'primary.main', mx: 'auto', mb: 1, width: 50, height: 50 }}>
                  <QuestionAnswer />
                </Avatar>
                <Typography variant="h4" color="primary" sx={{ fontWeight: 700 }}>
                  {questions.length}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Questions Generated
                </Typography>
              </Card>
            </Grid>
            
            <Grid item xs={12}>
              <Card sx={{ textAlign: 'center', p: 2 }}>
                <Avatar sx={{ bgcolor: 'primary.main', mx: 'auto', mb: 1, width: 50, height: 50 }}>
                  <Assessment />
                </Avatar>
                <Typography variant="h4" color="primary" sx={{ fontWeight: 700 }}>
                  {completedAnswers}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Answers Provided
                </Typography>
              </Card>
            </Grid>
          </Grid>
        </Grid>

        {/* Skills Preview */}
        {skills.length > 0 && (
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <School color="primary" />
                  Detected Skills
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {skills.slice(0, 10).map((skill, index) => (
                    <Chip 
                      key={index}
                      label={skill} 
                      color="primary" 
                      variant="outlined"
                      sx={{ 
                        '&:hover': {
                          transform: 'scale(1.05)',
                          transition: 'transform 0.2s ease-in-out'
                        }
                      }}
                    />
                  ))}
                  {skills.length > 10 && (
                    <Chip 
                      label={`+${skills.length - 10} more`} 
                      color="default" 
                      variant="outlined"
                    />
                  )}
                </Box>
                <Button 
                  variant="outlined" 
                  size="small" 
                  sx={{ mt: 2 }}
                  onClick={() => navigate('/upload')}
                >
                  View All Skills
                </Button>
              </CardContent>
            </Card>
          </Grid>
        )}

        {/* Quick Actions */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Quick Actions
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button 
                  variant="contained" 
                  startIcon={<UploadFile />}
                  onClick={() => navigate('/upload')}
                  disabled={skills.length > 0}
                >
                  {skills.length > 0 ? 'Resume Uploaded' : 'Upload Resume'}
                </Button>
                <Button 
                  variant="contained" 
                  startIcon={<QuestionAnswer />}
                  onClick={() => navigate('/questions')}
                  disabled={skills.length === 0}
                >
                  Generate Questions
                </Button>
                <Button 
                  variant="contained" 
                  startIcon={<Insights />}
                  onClick={() => navigate('/results')}
                  disabled={!feedback}
                >
                  View Results
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}