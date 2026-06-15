import { Link } from 'react-router-dom';

function NotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
      <h1 className="text-4xl font-bold text-gray-900">404</h1>
      <p className="mt-2 text-gray-600">Page not found.</p>
      <Link
        to="/"
        className="mt-4 rounded bg-amazon-orange px-4 py-2.5 text-sm font-semibold text-black hover:bg-amazon-yellow"
      >
        Go home
      </Link>
    </div>
  );
}

export default NotFound;
