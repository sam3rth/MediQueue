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
    <div className="bg-slate-900/40 border border-slate-800/85 rounded-2xl p-6 shadow-xl backdrop-blur-md">
      <h3 className="text-lg font-bold text-white mb-5 tracking-wide">Add Patient</h3>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Full Name *</label>
          <input
            {...register('name', { required: 'Name is required' })}
            className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700/80 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition-colors"
            placeholder="e.g. Ramesh Kumar"
          />
          {errors.name && <p className="text-red-400 text-xs mt-1.5 font-medium">{errors.name.message}</p>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Age</label>
            <input
              {...register('age')}
              type="number"
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700/80 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition-colors"
              placeholder="Years"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Gender</label>
            <select
              {...register('gender')}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700/80 rounded-xl text-white focus:outline-none focus:border-cyan-500 transition-colors"
            >
              <option value="">Select</option>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Phone</label>
          <input
            {...register('phone')}
            className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700/80 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition-colors"
            placeholder="Phone Number"
          />
        </div>

        {mutation.isError && (
          <div className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 p-3 rounded-xl font-medium">
            {mutation.error?.message || 'Failed to add patient to queue.'}
          </div>
        )}
        {mutation.isSuccess && (
          <div className="text-green-400 text-sm bg-green-500/10 border border-green-500/20 p-3 rounded-xl font-medium">
            Patient added to queue successfully!
          </div>
        )}

        <div className="space-y-3 pt-2">
          <button
            type="submit"
            onClick={() => setIsEmergencyClick(false)}
            disabled={mutation.isPending}
            className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-cyan-500/10 disabled:opacity-50"
          >
            {mutation.isPending && !isEmergencyClick ? 'Adding...' : 'Add to Queue'}
          </button>

          <button
            type="submit"
            onClick={() => setIsEmergencyClick(true)}
            disabled={mutation.isPending}
            className="w-full py-3 bg-gradient-to-r from-amber-600 to-red-600 hover:from-amber-500 hover:to-red-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-amber-500/10 flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <svg className="w-4 h-4 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            {mutation.isPending && isEmergencyClick ? 'Inserting Emergency...' : 'Add Emergency Patient'}
          </button>
        </div>
      </form>
    </div>
  );
}
