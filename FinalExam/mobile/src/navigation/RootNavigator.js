import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../hooks/useAuth';
import { LoadingView } from '../components/CommonUI';
import { COLORS } from '../theme/colors';

import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import AdminNoticeScreen from '../screens/AdminNoticeScreen';
import LeadsScreen from '../screens/LeadsScreen';
import LeadDetailScreen from '../screens/LeadDetailScreen';
import LeadFormScreen from '../screens/LeadFormScreen';
import QuotesScreen from '../screens/QuotesScreen';
import QuoteDetailScreen from '../screens/QuoteDetailScreen';
import QuoteFormScreen from '../screens/QuoteFormScreen';
import ConsultationsScreen from '../screens/ConsultationsScreen';
import FavoritesScreen from '../screens/FavoritesScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function SalesTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: COLORS.navy },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: '700', fontSize: 17 },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: { height: 60, paddingBottom: 7, paddingTop: 5 },
        tabBarIcon: ({ focused, color, size }) => {
          const icons = {
            LeadsTab: focused ? 'people' : 'people-outline',
            QuotesTab: focused ? 'document-text' : 'document-text-outline',
            ConsultTab: focused ? 'calendar' : 'calendar-outline',
            FavTab: focused ? 'bookmark' : 'bookmark-outline',
            ProfileTab: focused ? 'person' : 'person-outline',
          };
          return <Ionicons name={icons[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="LeadsTab" component={LeadsScreen} options={{ title: 'Khách hàng' }} />
      <Tab.Screen name="QuotesTab" component={QuotesScreen} options={{ title: 'Báo giá' }} />
      <Tab.Screen name="ConsultTab" component={ConsultationsScreen} options={{ title: 'Lịch hẹn' }} />
      <Tab.Screen name="FavTab" component={FavoritesScreen} options={{ title: 'Đã lưu' }} />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ title: 'Cá nhân' }} />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingView message="Đang khởi tạo phiên đăng nhập..." />;
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.navy },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      {!user ? (
        <>
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Đăng ký tài khoản' }} />
        </>
      ) : user.role === 'ADMIN' ? (
        <Stack.Screen
          name="AdminNotice"
          component={AdminNoticeScreen}
          options={{ title: 'Thông báo vai trò' }}
        />
      ) : (
        <>
          <Stack.Screen name="MainTabs" component={SalesTabs} options={{ headerShown: false }} />
          <Stack.Screen name="LeadDetail" component={LeadDetailScreen} options={{ title: 'Chi tiết khách hàng' }} />
          <Stack.Screen name="LeadForm" component={LeadFormScreen} options={{ title: 'Khách hàng tiềm năng' }} />
          <Stack.Screen name="QuoteDetail" component={QuoteDetailScreen} options={{ title: 'Chi tiết báo giá' }} />
          <Stack.Screen name="QuoteForm" component={QuoteFormScreen} options={{ title: 'Báo giá dự thảo' }} />
        </>
      )}
    </Stack.Navigator>
  );
}
