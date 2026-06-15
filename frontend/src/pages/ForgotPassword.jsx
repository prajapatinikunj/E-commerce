import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import api from '../services/api';
import toast from 'react-hot-toast';

const schema = yup.object({
  email: yup.string().email('Invalid email').required('Email is required'),
});

function ForgotPassword() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: yupResolver(schema) });

  const onSubmit = async (values) => {
    try {
      const { data } = await api.post('/auth/forgot-password', values);
      toast.success(data.message || 'If email exists, reset link will be sent.');
      if (data.resetToken) {
        // For mock implementation in dev, surface the token to the console for quick testing
        // eslint-disable-next-line no-console
        console.log('Mock reset token:', data.resetToken);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send reset email');
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col gap-4 rounded-md bg-white p-6 text-gray-900 shadow-sm">
      <h1 className="text-xl font-semibold text-gray-900">Password assistance</h1>
      <p className="text-sm text-gray-600">
        Enter the email address associated with your account.
      </p>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Email</label>
          <input
            type="email"
            className="w-full rounded border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-amazon-orange focus:ring-1 focus:ring-amazon-orange"
            {...register('email')}
          />
          {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center rounded bg-amazon-orange px-4 py-2.5 text-sm font-semibold text-black hover:bg-amazon-yellow disabled:opacity-60"
        >
          {isSubmitting ? 'Sending…' : 'Continue'}
        </button>
      </form>
    </div>
  );
}

export default ForgotPassword;

