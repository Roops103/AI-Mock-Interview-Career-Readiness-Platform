import React, { useState, useEffect, useCallback } from "react";
import { 
  Alert, 
  Box, 
  Card, 
  CardContent, 
  Typography, 
  Tabs, 
  Tab, 
  Table, 
  TableBody, 
  TableCell, 
  TableContainer, 
  TableHead, 
  TableRow, 
  Paper, 
  IconButton, 
  Chip, 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  Button, 
  Grid, 
  Snackbar,
  TextField
} from "@mui/material";
import { 
  Delete as DeleteIcon, 
  Edit as EditIcon, 
  Visibility as ViewIcon,
  People as PeopleIcon,
  Assessment as AssessmentIcon,
  Timeline as TimelineIcon,
  Settings as SettingsIcon
} from "@mui/icons-material";
import { useInterview } from "../state/InterviewContext";

function TabPanel({ children, value, index, ...other }) {
  return (
    <div role="tabpanel" hidden={value !== index} {...other}>
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

export default function AdminPage() {
  const { user } = useInterview();
  const [tabValue, setTabValue] = useState(0);
  const [users, setUsers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [analytics, setAnalytics] = useState({});
  const [selectedSession, setSelectedSession] = useState(null);
  const [sessionDialogOpen, setSessionDialogOpen] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState([]);
  const [settingsDialogOpen, setSettingsDialogOpen] = useState(false);
  const [editingSetting, setEditingSetting] = useState(null);

  const showSnackbar = useCallback((message, severity) => {
    setSnackbar({ open: true, message, severity });
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("http://localhost:5000/admin/users", {
        headers: {
          'X-User-ID': user?.id || '',
          'X-User-Role': user?.role || '',
          'Authorization': `Bearer ${user?.id || ''}`
        }
      });
      if (!response.ok) {
        if (response.status === 403) {
          showSnackbar("Admin access required", "error");
          return;
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setUsers(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching users:", error);
      showSnackbar("Failed to fetch users", "error");
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [showSnackbar, user]);

  const fetchSessions = async () => {
    try {
      const response = await fetch("http://localhost:5000/admin/sessions", {
        headers: {
          'X-User-ID': user?.id || '',
          'X-User-Role': user?.role || '',
          'Authorization': `Bearer ${user?.id || ''}`
        }
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setSessions(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching sessions:", error);
      showSnackbar("Failed to fetch sessions", "error");
      setSessions([]);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const response = await fetch("http://localhost:5000/admin/analytics", {
        headers: {
          'X-User-ID': user?.id || '',
          'X-User-Role': user?.role || '',
          'Authorization': `Bearer ${user?.id || ''}`
        }
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setAnalytics(data || {});
    } catch (error) {
      console.error("Error fetching analytics:", error);
      showSnackbar("Failed to fetch analytics", "error");
      setAnalytics({});
    }
  };

  const fetchSettings = async () => {
    try {
      const response = await fetch("http://localhost:5000/admin/settings", {
        headers: {
          'X-User-ID': user?.id || '',
          'X-User-Role': user?.role || '',
          'Authorization': `Bearer ${user?.id || ''}`
        }
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setSettings(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching settings:", error);
      showSnackbar("Failed to fetch settings", "error");
      setSettings([]);
    }
  };

  const deleteUser = async (userId) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    
    try {
      const response = await fetch(`http://localhost:5000/admin/users/${userId}`, {
        method: "DELETE",
        headers: {
          'X-User-ID': user?.id || '',
          'X-User-Role': user?.role || '',
          'Authorization': `Bearer ${user?.id || ''}`
        }
      });
      if (response.ok) {
        showSnackbar("User deleted successfully", "success");
        fetchUsers();
      } else {
        const error = await response.json();
        showSnackbar(error.error || "Failed to delete user", "error");
      }
    } catch (error) {
      showSnackbar("Failed to delete user", "error");
    }
  };

  const updateUserRole = async (userId, newRole) => {
    try {
      const response = await fetch(`http://localhost:5000/admin/users/${userId}/role`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          'X-User-ID': user?.id || '',
          'X-User-Role': user?.role || '',
          'Authorization': `Bearer ${user?.id || ''}`
        },
        body: JSON.stringify({ role: newRole })
      });
      if (response.ok) {
        showSnackbar("User role updated successfully", "success");
        fetchUsers();
      } else {
        const error = await response.json();
        showSnackbar(error.error || "Failed to update role", "error");
      }
    } catch (error) {
      showSnackbar("Failed to update role", "error");
    }
  };

  const viewSessionDetails = async (sessionId) => {
    try {
      const response = await fetch(`http://localhost:5000/admin/sessions/${sessionId}`, {
        headers: {
          'X-User-ID': user?.id || '',
          'X-User-Role': user?.role || '',
          'Authorization': `Bearer ${user?.id || ''}`
        }
      });
      const data = await response.json();
      setSelectedSession(data);
      setSessionDialogOpen(true);
    } catch (error) {
      showSnackbar("Failed to fetch session details", "error");
    }
  };

  const deleteSession = async (sessionId) => {
    if (!window.confirm("Are you sure you want to delete this session?")) return;
    
    try {
      const response = await fetch(`http://localhost:5000/admin/sessions/${sessionId}`, {
        method: "DELETE",
        headers: {
          'X-User-ID': user?.id || '',
          'X-User-Role': user?.role || '',
          'Authorization': `Bearer ${user?.id || ''}`
        }
      });
      if (response.ok) {
        showSnackbar("Session deleted successfully", "success");
        fetchSessions();
      } else {
        showSnackbar("Failed to delete session", "error");
      }
    } catch (error) {
      showSnackbar("Failed to delete session", "error");
    }
  };

  const updateSetting = async (key, value, description) => {
    try {
      const response = await fetch("http://localhost:5000/admin/settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          'X-User-ID': user?.id || '',
          'X-User-Role': user?.role || '',
          'Authorization': `Bearer ${user?.id || ''}`
        },
        body: JSON.stringify({ key, value, description })
      });
      if (response.ok) {
        showSnackbar("Setting updated successfully", "success");
        fetchSettings();
        setSettingsDialogOpen(false);
        setEditingSetting(null);
      } else {
        const error = await response.json();
        showSnackbar(error.error || "Failed to update setting", "error");
      }
    } catch (error) {
      showSnackbar("Failed to update setting", "error");
    }
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
    if (newValue === 0) fetchUsers();
    else if (newValue === 1) fetchSessions();
    else if (newValue === 2) fetchAnalytics();
    else if (newValue === 3) fetchSettings();
  };

  useEffect(() => {
    if (user?.role === "admin") {
      fetchUsers();
    }
  }, [user?.role, fetchUsers]);

  if (user?.role !== "admin") {
    return <Alert severity="warning">Admin access only.</Alert>;
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>Admin Dashboard</Typography>
      
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tabValue} onChange={handleTabChange}>
          <Tab icon={<PeopleIcon />} label="Users" />
          <Tab icon={<AssessmentIcon />} label="Sessions" />
          <Tab icon={<TimelineIcon />} label="Analytics" />
          <Tab icon={<SettingsIcon />} label="Settings" />
        </Tabs>
      </Box>

      <TabPanel value={tabValue} index={0}>
        <Typography variant="h6" gutterBottom>User Management</Typography>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
            <Typography>Loading users...</Typography>
          </Box>
        ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Email</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Created</TableCell>
                <TableCell>Last Login</TableCell>
                <TableCell>Interviews</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(users || []).map((user) => (
                <TableRow key={user.id}>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Chip 
                      label={user.role} 
                      color={user.role === 'admin' ? 'primary' : 'default'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>{new Date(user.created_at).toLocaleDateString()}</TableCell>
                  <TableCell>
                    {user.last_login ? new Date(user.last_login).toLocaleDateString() : 'Never'}
                  </TableCell>
                  <TableCell>{user.interview_count}</TableCell>
                  <TableCell>
                    <IconButton 
                      size="small" 
                      onClick={() => updateUserRole(user.id, user.role === 'admin' ? 'user' : 'admin')}
                    >
                      <EditIcon />
                    </IconButton>
                    {user.role !== 'admin' && (
                      <IconButton 
                        size="small" 
                        color="error" 
                        onClick={() => deleteUser(user.id)}
                      >
                        <DeleteIcon />
                      </IconButton>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        )}
      </TabPanel>

      <TabPanel value={tabValue} index={1}>
        <Typography variant="h6" gutterBottom>Interview Sessions</Typography>
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>User</TableCell>
                <TableCell>Skill</TableCell>
                <TableCell>Score</TableCell>
                <TableCell>Questions</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(sessions || []).map((session) => (
                <TableRow key={session.id}>
                  <TableCell>{session.user_email}</TableCell>
                  <TableCell>
                    <Chip label={session.skill} color="primary" size="small" />
                  </TableCell>
                  <TableCell>{session.score ? `${session.score.toFixed(1)}/10` : 'N/A'}</TableCell>
                  <TableCell>{session.questions_count}</TableCell>
                  <TableCell>{new Date(session.created_at).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <IconButton 
                      size="small" 
                      onClick={() => viewSessionDetails(session.id)}
                    >
                      <ViewIcon />
                    </IconButton>
                    <IconButton 
                      size="small" 
                      color="error" 
                      onClick={() => deleteSession(session.id)}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </TabPanel>

      <TabPanel value={tabValue} index={2}>
        <Typography variant="h6" gutterBottom>Analytics Overview</Typography>
        <Grid container spacing={3}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>Total Users</Typography>
                <Typography variant="h4">{analytics.total_users || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>Total Sessions</Typography>
                <Typography variant="h4">{analytics.total_sessions || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>Recent Sessions (7d)</Typography>
                <Typography variant="h4">{analytics.recent_sessions || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>Average Score</Typography>
                <Typography variant="h4">{analytics.average_score || 0}/10</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
        
        <Box sx={{ mt: 3 }}>
          <Typography variant="h6" gutterBottom>Top Skills</Typography>
          <Grid container spacing={2}>
            {analytics.top_skills?.map((skill, index) => (
              <Grid item key={index}>
                <Chip 
                  label={`${skill.skill} (${skill.count})`} 
                  color="primary" 
                  variant="outlined"
                />
              </Grid>
            ))}
          </Grid>
        </Box>
      </TabPanel>

      <TabPanel value={tabValue} index={3}>
        <Typography variant="h6" gutterBottom>System Settings</Typography>
        
        {(settings || []).map((setting) => (
          <Card key={setting.key} sx={{ mb: 2 }}>
            <CardContent>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 2 }}>
                <Box>
                  <Typography variant="h6" color="primary">
                    {setting.key.replace(/_/g, ' ').toUpperCase()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {setting.description}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Last updated: {new Date(setting.updated_at).toLocaleString()}
                  </Typography>
                </Box>
                <Button 
                  variant="outlined" 
                  size="small"
                  onClick={() => {
                    setEditingSetting(setting);
                    setSettingsDialogOpen(true);
                  }}
                >
                  Edit
                </Button>
              </Box>
              
              {setting.key === 'question_prompt_template' ? (
                <Box sx={{ 
                  backgroundColor: "grey.50", 
                  p: 2, 
                  borderRadius: 1,
                  border: 1,
                  borderColor: "grey.200"
                }}>
                  <Typography variant="body2" sx={{ 
                    fontFamily: "monospace", 
                    whiteSpace: "pre-wrap",
                    fontSize: "0.85rem"
                  }}>
                    {setting.value}
                  </Typography>
                </Box>
              ) : (
                <Typography variant="body1">
                  {setting.value}
                </Typography>
              )}
            </CardContent>
          </Card>
        ))}
        
        {settings.length === 0 && (
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                No system settings found. Default settings will be created automatically.
              </Typography>
            </CardContent>
          </Card>
        )}
      </TabPanel>

      {/* Session Details Dialog */}
      <Dialog open={sessionDialogOpen} onClose={() => setSessionDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Session Details</DialogTitle>
        <DialogContent>
          {selectedSession && (
            <Box>
              <Typography variant="subtitle1" gutterBottom>
                <strong>User:</strong> {selectedSession.user_email}
              </Typography>
              <Typography variant="subtitle1" gutterBottom>
                <strong>Skill:</strong> {selectedSession.skill}
              </Typography>
              <Typography variant="subtitle1" gutterBottom>
                <strong>Score:</strong> {selectedSession.score ? `${selectedSession.score.toFixed(1)}/10` : 'N/A'}
              </Typography>
              <Typography variant="subtitle1" gutterBottom>
                <strong>Date:</strong> {new Date(selectedSession.created_at).toLocaleString()}
              </Typography>
              
              <Box sx={{ mt: 2 }}>
                <Typography variant="h6" gutterBottom>Questions & Answers:</Typography>
                {selectedSession.questions?.map((question, index) => (
                  <Box key={index} sx={{ mb: 2, p: 2, border: '1px solid #ddd', borderRadius: 1 }}>
                    <Typography variant="subtitle2" gutterBottom>
                      <strong>Q{index + 1}:</strong> {question}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      <strong>Answer:</strong> {selectedSession.answers?.[index] || 'No answer provided'}
                    </Typography>
                  </Box>
                ))}
              </Box>
              
              {selectedSession.feedback && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="h6" gutterBottom>Feedback:</Typography>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                    {selectedSession.feedback}
                  </Typography>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSessionDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Settings Edit Dialog */}
      <Dialog open={settingsDialogOpen} onClose={() => {setSettingsDialogOpen(false); setEditingSetting(null);}} maxWidth="md" fullWidth>
        <DialogTitle>Edit Setting</DialogTitle>
        <DialogContent>
          {editingSetting && (
            <Box sx={{ mt: 2 }}>
              <TextField
                fullWidth
                label="Setting Key"
                value={editingSetting.key}
                disabled
                sx={{ mb: 2 }}
              />
              <TextField
                fullWidth
                label="Description"
                value={editingSetting.description}
                disabled
                sx={{ mb: 2 }}
              />
              <TextField
                fullWidth
                multiline
                rows={editingSetting.key === 'question_prompt_template' ? 12 : 4}
                label="Value"
                value={editingSetting.value}
                onChange={(e) => setEditingSetting({...editingSetting, value: e.target.value})}
                sx={{ 
                  '& .MuiInputBase-input': {
                    fontFamily: editingSetting.key === 'question_prompt_template' ? 'monospace' : 'inherit',
                    fontSize: editingSetting.key === 'question_prompt_template' ? '0.9rem' : 'inherit'
                  }
                }}
              />
              {editingSetting.key === 'question_prompt_template' && (
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                  💡 Use {"{skill}"} as a placeholder for the skill name. The prompt will be formatted with the actual skill when generating questions.
                </Typography>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => {setSettingsDialogOpen(false); setEditingSetting(null);}}>
            Cancel
          </Button>
          <Button 
            onClick={() => editingSetting && updateSetting(editingSetting.key, editingSetting.value, editingSetting.description)}
            variant="contained"
          >
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        message={snackbar.message}
      />
    </Box>
  );
}


