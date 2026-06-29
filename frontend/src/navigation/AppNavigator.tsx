import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import {
  LoginScreen,
  RegisterScreen,
  TenantSearchScreen,
  PropertyDetailScreen,
  OwnerDashboardScreen,
  AddPropertyScreen,
  OwnerRequestsScreen,
  ScheduleMeetingScreen,
  TenantRequestsScreen,
  NotificationsScreen,
  ProfileScreen,
  NearbySearchScreen,
} from '../screens';
import { AuthStackParamList, RootStackParamList } from '../types';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const AuthStackNav = createNativeStackNavigator<AuthStackParamList>();
const MainStack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator();

const tabIcon = (routeName: string): keyof typeof Ionicons.glyphMap => {
  switch (routeName) {
    case 'Search':
      return 'search';
    case 'Dashboard':
      return 'home';
    case 'Requests':
      return 'file-tray-full';
    case 'Notifications':
      return 'notifications';
    case 'Profile':
      return 'person';
    default:
      return 'ellipse';
  }
};

const useTabScreenOptions = () => {
  const { colors } = useTheme();
  return ({ route }: { route: { name: string } }) => ({
    tabBarActiveTintColor: colors.primary,
    tabBarInactiveTintColor: colors.textSubtle,
    tabBarIcon: ({ color, size }: { color: string; size: number }) => (
      <Ionicons name={tabIcon(route.name)} size={size} color={color} />
    ),
  });
};

const AuthStack = () => (
  <AuthStackNav.Navigator screenOptions={{ headerShown: false }}>
    <AuthStackNav.Screen name="Login" component={LoginScreen} />
    <AuthStackNav.Screen name="Register" component={RegisterScreen} />
  </AuthStackNav.Navigator>
);

const TenantTabs = () => {
  const screenOptions = useTabScreenOptions();
  return (
    <Tab.Navigator screenOptions={screenOptions}>
      <Tab.Screen name="Search" component={TenantSearchScreen} />
      <Tab.Screen name="Requests" component={TenantRequestsScreen} />
      <Tab.Screen name="Notifications" component={NotificationsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

const OwnerTabs = () => {
  const screenOptions = useTabScreenOptions();
  return (
    <Tab.Navigator screenOptions={screenOptions}>
      <Tab.Screen name="Dashboard" component={OwnerDashboardScreen} />
      <Tab.Screen name="Requests" component={OwnerRequestsScreen} />
      <Tab.Screen name="Notifications" component={NotificationsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

const MainNavigator = () => {
  const { user } = useAuth();

  return (
    <MainStack.Navigator>
      {user?.role === 'owner' ? (
        <>
          <MainStack.Screen name="OwnerMain" component={OwnerTabs} options={{ headerShown: false }} />
          <MainStack.Screen name="AddProperty" component={AddPropertyScreen} options={{ title: 'Add Property' }} />
          <MainStack.Screen name="EditProperty" component={AddPropertyScreen} options={{ title: 'Edit Property' }} />
          <MainStack.Screen name="PropertyDetail" component={PropertyDetailScreen} options={{ title: 'Property Details' }} />
          <MainStack.Screen name="ScheduleMeeting" component={ScheduleMeetingScreen} options={{ title: 'Schedule Meeting' }} />
        </>
      ) : (
        <>
          <MainStack.Screen name="TenantMain" component={TenantTabs} options={{ headerShown: false }} />
          <MainStack.Screen name="PropertyDetail" component={PropertyDetailScreen} options={{ title: 'Property Details' }} />
          <MainStack.Screen name="NearbySearch" component={NearbySearchScreen} options={{ title: 'Nearby Search' }} />
        </>
      )}
    </MainStack.Navigator>
  );
};

export const AppNavigator = () => {
  const { token, loading } = useAuth();
  const { colors } = useTheme();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.appBg }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return token ? <MainNavigator /> : <AuthStack />;
};

export default AppNavigator;
