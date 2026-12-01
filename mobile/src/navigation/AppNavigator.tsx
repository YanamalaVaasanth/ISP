import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { Brain, FileQuestion, GraduationCap, LayoutDashboard, User } from 'lucide-react-native';

// Auth Screens
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';

// Teacher Screens
import DashboardScreen from '../screens/teacher/DashboardScreen';
import CreateClassScreen from '../screens/teacher/CreateClassScreen';
import LiveDashboardScreen from '../screens/teacher/LiveDashboardScreen';
import QuizManagerScreen from '../screens/teacher/QuizManagerScreen';
import QuizCreatorScreen from '../screens/teacher/QuizCreatorScreen';
import QuizAnalyticsScreen from '../screens/teacher/QuizAnalyticsScreen';
import AIMonitoringScreen from '../screens/teacher/AIMonitoringScreen';
import DocumentUploadScreen from '../screens/teacher/DocumentUploadScreen';
import ProfileScreen from '../screens/teacher/ProfileScreen';

// Student Screens
import JoinClassScreen from '../screens/student/JoinClassScreen';
import LiveFeedbackScreen from '../screens/student/LiveFeedbackScreen';
import AITutorScreen from '../screens/student/AITutorScreen';
import StudentMaterialsScreen from '../screens/student/StudentMaterialsScreen';
import StudentQuizzesScreen from '../screens/student/StudentQuizzesScreen';
import StudentReportScreen from '../screens/student/StudentReportScreen';

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  TeacherHome: undefined;
  CreateClass: undefined;
  LiveDashboard: { sessionId: string; className: string };
  QuizCreator: { quizId?: string; sessionId?: string };
  QuizAnalytics: { quizId: string };
  DocumentUpload: { sessionId: string };
  StudentJoin: undefined;
  StudentLive: { sessionId: string };
  StudentTutor: { sessionId: string };
  StudentMaterials: { sessionId: string };
  StudentQuizzes: { sessionId: string };
  StudentReport: { sessionId: string };
};

const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator();

function TeacherTabNavigator() {
  const { colors } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          paddingBottom: 6,
          height: 60,
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({ color, size }) => <LayoutDashboard size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Quizzes"
        component={QuizManagerScreen}
        options={{
          tabBarLabel: 'Quizzes',
          tabBarIcon: ({ color, size }) => <FileQuestion size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="AIMonitoring"
        component={AIMonitoringScreen}
        options={{
          tabBarLabel: 'AI Alerts',
          tabBarIcon: ({ color, size }) => <Brain size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { role } = useAuth();
  const { colors } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.card,
          shadowColor: 'transparent',
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        },
        headerTintColor: colors.textPrimary,
        headerTitleStyle: {
          fontWeight: '700',
        },
        cardStyle: {
          backgroundColor: colors.background,
        },
      }}
    >
      {role === null ? (
        // Unauthenticated flow
        <>
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Register' }} />
          <Stack.Screen name="StudentJoin" component={JoinClassScreen} options={{ headerShown: false }} />
        </>
      ) : role === 'teacher' ? (
        // Teacher flow
        <>
          <Stack.Screen name="TeacherHome" component={TeacherTabNavigator} options={{ headerShown: false }} />
          <Stack.Screen name="CreateClass" component={CreateClassScreen} options={{ title: 'Create Class' }} />
          <Stack.Screen name="LiveDashboard" component={LiveDashboardScreen} options={{ title: 'Live Session' }} />
          <Stack.Screen name="QuizCreator" component={QuizCreatorScreen} options={{ title: 'Quiz Creator' }} />
          <Stack.Screen name="QuizAnalytics" component={QuizAnalyticsScreen} options={{ title: 'Quiz Analytics' }} />
          <Stack.Screen name="DocumentUpload" component={DocumentUploadScreen} options={{ title: 'Upload Materials' }} />
        </>
      ) : (
        // Student flow
        <>
          <Stack.Screen name="StudentLive" component={LiveFeedbackScreen} options={{ headerShown: false }} />
          <Stack.Screen name="StudentTutor" component={AITutorScreen} options={{ title: 'AI Study Tutor' }} />
          <Stack.Screen name="StudentMaterials" component={StudentMaterialsScreen} options={{ title: 'Lecture Documents' }} />
          <Stack.Screen name="StudentQuizzes" component={StudentQuizzesScreen} options={{ title: 'Quizzes' }} />
          <Stack.Screen name="StudentReport" component={StudentReportScreen} options={{ title: 'Lecture Report', headerLeft: () => null }} />
        </>
      )}
    </Stack.Navigator>
  );
}
