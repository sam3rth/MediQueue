'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { patientService } from '@/services/patient.service';
import { queueService } from '@/services/queue.service';

interface AddPatientFormProps {
  onSuccess?: () => void;
}

interface FormData {
  name: string;
  phone: string;
  age: string;
  gender: string;
}

export default function AddPatientForm({ onSuccess }: AddPatientFormProps) {
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>();
  const [isEmergencyClick, setIsEmergencyClick] = useState(false);

  const mutation = useMutation({
    mutationFn: async ({ data, isEmergency }: { data: FormData; isEmergency: boolean }) => {
      const patient = await patientService.createPatient({
        name: data.name,
        phone: data.phone || undefined,
        age: data.age ? parseInt(data.age) : undefined,
        gender: data.gender || undefined,
      });
      if (isEmergency) {
        await queueService.addEmergencyToQueue(patient.id);
      } else {
        await queueService.addToQueue(patient.id);
      }
    },
    onSuccess: () => {
      reset();
      queryClient.invalidateQueries({ queryKey: ['queue'] });
      if (onSuccess) onSuccess();
    },
  });

  const onSubmit = (data: FormData) => {
    mutation.mutate({ data, isEmergency: isEmergencyClick });
  };

  return (
    <div className="bg-white dark:bg-slate-900/40 border border-slate-300 dark:border-slate-800/85 rounded-2xl p-6 shadow-sm dark:shadow-xl backdrop-blur-md transition-colors duration-200">
      <h3 className="text-xl font-black text-slate-950 dark:text-white mb-5 tracking-tight">Add Patient</h3>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-xs font-black text-slate-800 dark:text-slate-300 uppercase tracking-wider mb-1.5">Full Name *</label>
          <input
            {...register('name', { required: 'Name is required' })}
            className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700/80 rounded-xl text-slate-950 dark:text-white font-bold placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-cyan-600 dark:focus:border-cyan-500 focus:ring-2 focus:ring-cyan-600/30 transition-all text-sm"
            placeholder="e.g. Ramesh Kumar"
          />
          {errors.name && <p className="text-red-600 dark:text-red-400 text-xs mt-1.5 font-bold">{errors.name.message}</p>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-black text-slate-800 dark:text-slate-300 uppercase tracking-wider mb-1.5">Age</label>
            <input
              {...register('age')}
              type="number"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700/80 rounded-xl text-slate-950 dark:text-white font-bold placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-cyan-600 dark:focus:border-cyan-500 focus:ring-2 focus:ring-cyan-600/30 transition-all text-sm"
              placeholder="Years"
            />
          </div>
          <div>
            <label className="block text-xs font-black text-slate-800 dark:text-slate-300 uppercase tracking-wider mb-1.5">Gender</label>
            <select
              {...register('gender')}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700/80 rounded-xl text-slate-950 dark:text-white font-bold focus:outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-cyan-600 dark:focus:border-cyan-500 focus:ring-2 focus:ring-cyan-600/30 transition-all text-sm"
            >
              <option value="">Select</option>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-black text-slate-800 dark:text-slate-300 uppercase tracking-wider mb-1.5">Phone</label>
          <input
            {...register('phone')}
            className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700/80 rounded-xl text-slate-950 dark:text-white font-bold placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-cyan-600 dark:focus:border-cyan-500 focus:ring-2 focus:ring-cyan-600/30 transition-all text-sm"
            placeholder="Phone Number"
          />
        </div>

        {mutation.isError && (
          <div className="text-red-950 dark:text-red-400 text-sm bg-red-100 dark:bg-red-500/10 border border-red-300 dark:border-red-500/20 p-3 rounded-xl font-bold">
            {mutation.error?.message || 'Failed to add patient to queue.'}
          </div>
        )}
        {mutation.isSuccess && (
          <div className="text-emerald-950 dark:text-green-400 text-sm bg-emerald-100 dark:bg-green-500/10 border border-emerald-300 dark:border-green-500/20 p-3 rounded-xl font-bold">
            Patient added to queue successfully!
          </div>
        )}

        <div className="space-y-3 pt-2">
          <button
            type="submit"
            onClick={() => setIsEmergencyClick(false)}
            disabled={mutation.isPending}
            className="w-full py-3.5 bg-cyan-600 hover:bg-cyan-500 text-white font-extrabold text-base rounded-xl transition-all shadow-md shadow-cyan-600/20 disabled:opacity-50"
          >
            {mutation.isPending && !isEmergencyClick ? 'Adding...' : 'Add to Queue'}
          </button>

          <button
            type="submit"
            onClick={() => setIsEmergencyClick(true)}
            disabled={mutation.isPending}
            className="w-full py-3.5 bg-gradient-to-r from-amber-600 to-red-600 hover:from-amber-500 hover:to-red-500 text-white font-extrabold text-base rounded-xl transition-all shadow-md shadow-amber-600/20 flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <svg className="w-4 h-4 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            {mutation.isPending && isEmergencyClick ? 'Inserting Emergency...' : 'Add Emergency Patient'}
          </button>
        </div>
      </form>
    </div>
  );
}
