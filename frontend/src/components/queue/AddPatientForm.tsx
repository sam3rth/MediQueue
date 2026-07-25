'use client';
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

  const mutation = useMutation({
    mutationFn: async (data: FormData) => {
      const patient = await patientService.createPatient({
        name: data.name,
        phone: data.phone || undefined,
        age: data.age ? parseInt(data.age) : undefined,
        gender: data.gender || undefined,
      });
      await queueService.addToQueue(patient.id);
    },
    onSuccess: () => {
      reset();
      queryClient.invalidateQueries({ queryKey: ['queue'] });
      if (onSuccess) onSuccess();
    },
  });

  const onSubmit = (data: FormData) => {
    mutation.mutate(data);
  };

  return (
    <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-6 shadow-xl">
      <h3 className="text-lg font-semibold text-white mb-4">Add Patient</h3>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Full Name *</label>
          <input
            {...register('name', { required: 'Name is required' })}
            className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-cyan-500"
            placeholder="e.g. John Doe"
          />
          {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name.message}</p>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Age</label>
            <input
              {...register('age')}
              type="number"
              className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-cyan-500"
              placeholder="Years"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Gender</label>
            <select
              {...register('gender')}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-cyan-500"
            >
              <option value="">Select</option>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Phone</label>
          <input
            {...register('phone')}
            className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-cyan-500"
            placeholder="Phone Number"
          />
        </div>

        {mutation.isError && (
          <div className="text-red-400 text-sm bg-red-500/10 p-2 rounded">
            Failed to add patient.
          </div>
        )}
        {mutation.isSuccess && (
          <div className="text-green-400 text-sm bg-green-500/10 p-2 rounded">
            Patient added to queue!
          </div>
        )}

        <button
          type="submit"
          disabled={mutation.isPending}
          className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
        >
          {mutation.isPending ? 'Adding...' : 'Add to Queue'}
        </button>
      </form>
    </div>
  );
}
