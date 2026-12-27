import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Page not found</h1>
      <p className="text-sm text-gray-500 mb-6">
        That route isn’t part of this site.
      </p>
      <Link to="/" className="text-sm link-underline">← Back to home</Link>
    </div>
  );
}
