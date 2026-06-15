import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import toast from 'react-hot-toast';

const schema = yup.object({
  password: yup.string().min(6, 'At least 6 characters').required('Password is required'),
});

function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: yupResolver(schema) });

  const onSubmit = async (values) => {
    try {
      await api.post(`/auth/reset-password/${token}`, values);
      toast.success('Password updated. You can now sign in.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset password');
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col gap-4 rounded-md bg-white p-6 text-gray-900 shadow-sm">
      <h1 className="text-xl font-semibold text-gray-900">Reset your password</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">New password</label>
          <input
            type="password"
            className="w-full rounded border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-amazon-orange focus:ring-1 focus:ring-amazon-orange"
            {...register('password')}
          />
          {errors.password && (
            <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
          )}
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center rounded bg-amazon-orange px-4 py-2.5 text-sm font-semibold text-black hover:bg-amazon-yellow disabled:opacity-60"
        >
          {isSubmitting ? 'Saving…' : 'Update password'}
        </button>
      </form>
    </div>
  );
}

export default ResetPassword;

