import React, { useRef, useState } from "react";
import { 
  Box, 
  Button, 
  Card, 
  CardContent, 
  Chip, 
  Typography, 
  LinearProgress,
  Alert,
  Paper,
  Avatar,
  Grid,
  Divider
} from "@mui/material";
import { 
  CloudUpload, 
  Description, 
  CheckCircle, 
  School,
  ArrowForward
} from "@mui/icons-material";
import { useInterview } from "../state/InterviewContext";

export default function UploadPage() {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const { skills, setSkills, setQuestions, setAnswers, setFeedback } = useInterview();

  const uploadResume = async (file) => {
    setUploading(true);
    setUploadedFile(file);
    try {
      const dataForm = new FormData();
      dataForm.append("file", file);
      const res = await fetch("http://localhost:5000/upload_resume", {
        method: "POST",
        body: dataForm,
      });
      const data = await res.json();
      setSkills(data.skills || []);
      setQuestions([]);
      setAnswers([]);
      setFeedback("");
    } catch (error) {
      console.error("Upload error:", error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Box>
      {/* Upload Section */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 4 }}>
          <Box sx={{ textAlign: 'center', mb: 3 }}>
            <Avatar sx={{ 
              bgcolor: 'primary.main', 
              width: 80, 
              height: 80, 
              mx: 'auto', 
              mb: 2 
            }}>
              <CloudUpload sx={{ fontSize: 40 }} />
            </Avatar>
            <Typography variant="h4" gutterBottom sx={{ fontWeight: 700 }}>
              Upload Your Resume
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 600, mx: 'auto' }}>
              Upload your resume in PDF format and we'll automatically extract your skills to generate personalized interview questions.
            </Typography>
          </Box>

          <Paper 
            sx={{ 
              p: 3, 
              border: '2px dashed',
              borderColor: 'primary.main',
              borderRadius: 2,
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              '&:hover': {
                borderColor: 'primary.dark',
                backgroundColor: 'action.hover',
              }
            }}
            onClick={() => fileRef.current?.click()}
          >
            <input
              ref={fileRef}
              type="file"
              accept=".pdf"
              style={{ display: "none" }}
              onChange={(e) => e.target.files[0] && uploadResume(e.target.files[0])}
            />
            
            {uploading ? (
              <Box>
                <LinearProgress sx={{ mb: 2 }} />
                <Typography variant="body1" color="primary">
                  Processing your resume...
                </Typography>
              </Box>
            ) : uploadedFile ? (
              <Box>
                <CheckCircle color="success" sx={{ fontSize: 40, mb: 1 }} />
                <Typography variant="h6" color="success" gutterBottom>
                  Resume Uploaded Successfully!
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {uploadedFile.name}
                </Typography>
              </Box>
            ) : (
              <Box>
                <Description sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
                <Typography variant="h6" gutterBottom>
                  Click to upload or drag and drop
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  PDF files only
                </Typography>
                <Button variant="contained" size="large">
                  Choose File
                </Button>
              </Box>
            )}
          </Paper>
        </CardContent>
      </Card>

      {/* Skills Detection Results */}
      {skills.length > 0 && (
        <Card>
          <CardContent sx={{ p: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
              <Avatar sx={{ bgcolor: 'primary.main' }}>
                <School />
              </Avatar>
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  Skills Detected
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  We found {skills.length} skills in your resume
                </Typography>
              </Box>
            </Box>

            <Alert severity="success" sx={{ mb: 3 }}>
              Great! We've successfully extracted {skills.length} skills from your resume. 
              You can now proceed to generate interview questions.
            </Alert>

            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" gutterBottom>
                Your Skills:
              </Typography>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                {skills.map((skill, index) => (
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
              </Box>
            </Box>

            <Divider sx={{ my: 3 }} />

            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h6" gutterBottom>
                Ready for the next step?
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Go to the Questions page to select a skill and generate personalized interview questions.
              </Typography>
              <Button 
                variant="contained" 
                size="large"
                endIcon={<ArrowForward />}
                onClick={() => window.location.href = '/questions'}
              >
                Generate Questions
              </Button>
            </Box>
          </CardContent>
        </Card>
      )}

      {/* Tips Section */}
      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            💡 Tips for Better Results
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} md={4}>
              <Box sx={{ textAlign: 'center', p: 2 }}>
                <Typography variant="h6" color="primary" gutterBottom>
                  📄 Format
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Use a well-structured PDF resume with clear sections for skills and experience.
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} md={4}>
              <Box sx={{ textAlign: 'center', p: 2 }}>
                <Typography variant="h6" color="primary" gutterBottom>
                  🎯 Skills
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Include specific technical skills, tools, and technologies you've worked with.
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} md={4}>
              <Box sx={{ textAlign: 'center', p: 2 }}>
                <Typography variant="h6" color="primary" gutterBottom>
                  📝 Content
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Make sure your resume is up-to-date with your latest skills and experience.
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    </Box>
  );
}