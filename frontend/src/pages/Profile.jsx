import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useDispatch, useSelector } from 'react-redux';
import api from '../services/api';
import { fetchProfile, setUser } from '../redux/slices/authSlice';
import toast from 'react-hot-toast';

const schema = yup.object({
  name: yup.string().required('Name is required'),
  phone: yup.string().optional(),
});

function Profile() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: yupResolver(schema) });

  useEffect(() => {
    dispatch(fetchProfile())
      .unwrap()
      .then((u) => reset({ name: u.name, phone: u.phone || '' }))
      .catch(() => {});
  }, [dispatch, reset]);

  const onSubmit = async (values) => {
    try {
      const { data } = await api.put('/users/profile', values);
      dispatch(setUser(data.user));
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-md bg-white p-6 text-sm text-gray-900 shadow-sm">
      <h1 className="mb-4 text-lg font-semibold text-gray-900">Your profile</h1>
      <p className="mb-4 text-xs text-gray-600">{user?.email}</p>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-700">Name</label>
          <input
            className="w-full rounded border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-amazon-orange focus:ring-1 focus:ring-amazon-orange"
            {...register('name')}
          />
          {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-700">Phone</label>
          <input
            className="w-full rounded border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-amazon-orange focus:ring-1 focus:ring-amazon-orange"
            {...register('phone')}
          />
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded bg-amazon-orange px-4 py-2.5 text-sm font-semibold text-black hover:bg-amazon-yellow disabled:opacity-60"
        >
          {isSubmitting ? 'Saving…' : 'Save changes'}
        </button>
      </form>
    </div>
  );
}

export default Profile;

