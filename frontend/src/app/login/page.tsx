import type { Metadata } from 'next';
import LoginForm from '@/components/auth/LoginForm';

export const metadata: Metadata = {
  title: 'Login — MediQueue',
  description: 'Sign in to MediQueue clinic queue management system',
};

export default function LoginPage() {
  return <LoginForm />;
}
