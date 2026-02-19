import React from "react";
import { 
  AppBar, 
  Box, 
  CssBaseline, 
  Divider, 
  Drawer, 
  IconButton, 
  List, 
  ListItem, 
  ListItemButton, 
  ListItemIcon, 
  ListItemText, 
  Toolbar, 
  Typography,
  Avatar,
  Chip,
  Badge,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import HomeIcon from "@mui/icons-material/Home";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import QuestionAnswerIcon from "@mui/icons-material/QuestionAnswer";
import InsightsIcon from "@mui/icons-material/Insights";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import LogoutIcon from "@mui/icons-material/Logout";
import PersonIcon from "@mui/icons-material/Person";
import LightModeIcon from "@mui/icons-material/LightMode";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useInterview } from "../state/InterviewContext";
import { useTheme } from "../theme/ThemeProvider";

const drawerWidth = 280;

export default function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, setUser, skills, questions } = useInterview();
  const { darkMode, toggleTheme } = useTheme();

  const handleDrawerToggle = () => {
    setMobileOpen(prevState => !prevState);
  };

  const items = [
    { text: "Dashboard", icon: <HomeIcon />, to: "/", badge: null },
    { text: "Upload Resume", icon: <UploadFileIcon />, to: "/upload", badge: skills.length > 0 ? skills.length : null },
    { text: "Generate Questions", icon: <QuestionAnswerIcon />, to: "/questions", badge: questions.length > 0 ? questions.length : null },
    { text: "Results & Feedback", icon: <InsightsIcon />, to: "/results", badge: null },
  ];

  if (user?.role === "admin") {
    items.push({ text: "Admin Panel", icon: <AdminPanelSettingsIcon />, to: "/admin", badge: null });
  }

  const drawer = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box sx={{ 
        p: 3, 
        background: 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)',
        color: 'white',
        textAlign: 'center'
      }}>
        <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
          🎯 Interview AI
        </Typography>
        <Typography variant="body2" sx={{ opacity: 0.9 }}>
          Smart Interview Assistant
        </Typography>
      </Box>

      {/* User Info */}
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar sx={{ 
            bgcolor: 'primary.main',
            width: 40,
            height: 40
          }}>
            <PersonIcon />
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle2" noWrap>
              {user?.email || 'Guest'}
            </Typography>
            <Chip 
              label={user?.role || 'User'} 
              size="small" 
              color={user?.role === 'admin' ? 'secondary' : 'default'}
              sx={{ mt: 0.5 }}
            />
          </Box>
        </Box>
      </Box>

      {/* Navigation */}
      <Box sx={{ flex: 1, overflow: 'auto' }}>
        <List sx={{ px: 1, py: 2 }}>
          {items.map(item => (
            <ListItem key={item.text} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                selected={location.pathname === item.to}
                onClick={() => navigate(item.to)}
                sx={{
                  borderRadius: 2,
                  mx: 1,
                  '&.Mui-selected': {
                    background: 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)',
                    color: 'white',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%)',
                    },
                    '& .MuiListItemIcon-root': {
                      color: 'white',
                    },
                    '& .MuiListItemText-primary': {
                      fontWeight: 600,
                    }
                  },
                  '&:hover': {
                    background: 'rgba(37, 99, 235, 0.08)',
                    transform: 'translateX(4px)',
                    transition: 'all 0.2s ease-in-out',
                  },
                  transition: 'all 0.2s ease-in-out',
                }}
              >
                <ListItemIcon sx={{ minWidth: 40 }}>
                  {item.badge ? (
                    <Badge badgeContent={item.badge} color="secondary">
                      {item.icon}
                    </Badge>
                  ) : (
                    item.icon
                  )}
                </ListItemIcon>
                <ListItemText 
                  primary={item.text}
                  primaryTypographyProps={{
                    fontWeight: location.pathname === item.to ? 600 : 400,
                  }}
                />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Box>

      {/* Footer */}
      <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
        <ListItemButton
          onClick={() => { setUser(null); navigate("/auth"); }}
          sx={{
            borderRadius: 2,
            color: 'error.main',
            '&:hover': {
              background: 'rgba(239, 68, 68, 0.08)',
              transform: 'translateX(4px)',
            },
            transition: 'all 0.2s ease-in-out',
          }}
        >
          <ListItemIcon sx={{ color: 'error.main', minWidth: 40 }}>
            <LogoutIcon />
          </ListItemIcon>
          <ListItemText primary="Logout" />
        </ListItemButton>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: "flex", minHeight: '100vh' }}>
      <CssBaseline />
      <AppBar 
        position="fixed" 
        sx={{ 
          zIndex: theme => theme.zIndex.drawer + 1,
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          ml: { sm: `${drawerWidth}px` },
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <IconButton 
              color="inherit" 
              edge="start" 
              onClick={handleDrawerToggle} 
              sx={{ mr: 2, display: { sm: "none" } }}
            >
              <MenuIcon />
            </IconButton>
            <Typography variant="h6" noWrap component="div">
              {location.pathname === '/' ? 'Dashboard' : 
               location.pathname === '/upload' ? 'Upload Resume' :
               location.pathname === '/questions' ? 'Generate Questions' :
               location.pathname === '/results' ? 'Results & Feedback' :
               location.pathname === '/admin' ? 'Admin Panel' : 'Interview Assistant'}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconButton 
              color="inherit" 
              onClick={toggleTheme}
              sx={{ 
                background: 'rgba(255, 255, 255, 0.1)',
                '&:hover': {
                  background: 'rgba(255, 255, 255, 0.2)',
                }
              }}
            >
              {darkMode ? <LightModeIcon /> : <DarkModeIcon />}
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>
      <Box 
        component="nav" 
        sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }} 
        aria-label="navigation"
      >
        <Drawer 
          variant="temporary" 
          open={mobileOpen} 
          onClose={handleDrawerToggle} 
          ModalProps={{ keepMounted: true }} 
          sx={{ 
            display: { xs: "block", sm: "none" }, 
            "& .MuiDrawer-paper": { 
              boxSizing: "border-box", 
              width: drawerWidth 
            } 
          }}
        >
          {drawer}
        </Drawer>
        <Drawer 
          variant="permanent" 
          sx={{ 
            display: { xs: "none", sm: "block" }, 
            "& .MuiDrawer-paper": { 
              boxSizing: "border-box", 
              width: drawerWidth 
            } 
          }} 
          open
        >
          {drawer}
        </Drawer>
      </Box>
      <Box 
        component="main" 
        sx={{ 
          flexGrow: 1, 
          p: { xs: 2, sm: 3 }, 
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          background: darkMode 
            ? 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)'
            : 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
          minHeight: '100vh',
        }}
      >
        <Toolbar />
        <Box sx={{ 
          maxWidth: '1200px', 
          mx: 'auto',
          animation: 'fadeIn 0.5s ease-in-out'
        }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}