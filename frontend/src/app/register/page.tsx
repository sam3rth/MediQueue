'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import RegisterForm from '@/components/auth/RegisterForm';
import SetupWizard from '@/components/auth/SetupWizard';
import type { RegisterResponse } from '@/types';

export default function RegisterPage() {
  const router = useRouter();
  const [setupData, setSetupData] = useState<RegisterResponse | null>(null);

  const handleRegisterSuccess = (result: RegisterResponse) => {
    localStorage.setItem('accessToken', result.accessToken);
    localStorage.setItem('user', JSON.stringify(result.doctor));
    setSetupData(result);
  };

  const handleWizardComplete = () => {
    router.push('/dashboard');
  };

  return (
    <>
      {!setupData && <RegisterForm onSuccess={handleRegisterSuccess} />}
      {setupData && (
        <SetupWizard
          isOpen={true}
          doctorUsername={setupData.doctor.username}
          compoundUsername={setupData.compounder.username}
          compoundPassword={setupData.compoundPassword}
          accessToken={setupData.accessToken}
          onComplete={handleWizardComplete}
        />
      )}
    </>
  );
}
