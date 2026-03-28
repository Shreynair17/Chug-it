import type { StackNavigationProp } from '@react-navigation/stack';
import type { RouteProp } from '@react-navigation/native';

export type RootStackParamList = {
  Onboarding: undefined;
  Home: undefined;
  Settings: undefined;
};

export type NavProp<T extends keyof RootStackParamList> = StackNavigationProp<RootStackParamList, T>;
export type RouteP<T extends keyof RootStackParamList> = RouteProp<RootStackParamList, T>;
