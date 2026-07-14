import React from 'react';
import type { UserProfile } from '../types';
import type { Patient } from '../services/apiService';

const demoProfile: UserProfile = {
  uid: 'demo-patient',
  email: '',
  name: 'Paciente demonstrativo',
  phone: '',
  role: 'patient',
  targets: { energy: 1850, protein: 130, carbs: 190, fats: 60, weight: 72 },
  currentWeight: 77.4,
};

const demoPatient: Patient = {
  id: 'demo-patient',
  grupo: 'demo-patient',
  name: 'Paciente demonstrativo',
  startDate: '2026-06-15',
  endDate: '2026-09-15',
  targets: { energy: 1850, protein: 130, carbs: 190, fats: 60 },
  initialWeight: 78.6,
  finalWeight: 72,
  goal: 'Demonstração de interface',
  medication: '',
  email: '',
};

export const useAuth = () => ({
  currentUser: { uid: 'demo-patient', email: null } as never,
  userProfile: demoProfile,
  loading: false,
  sheetsPatient: demoPatient,
  refreshProfile: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => <>{children}</>;
