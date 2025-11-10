import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext.jsx';

function AdminLogin() {
  const navigate = useNavigate();
  const { adminLogin } = useAdmin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await adminLogin(email, password);
    setLoading(false);
    if (res.success) navigate('/admin');
    else setError(res.message || 'Login failed');
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
      <form onSubmit={submit} className="bg-white p-6 rounded border w-full max-w-sm space-y-4">
        <h1 className="text-xl font-semibold">Admin Sign In</h1>
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <input className="w-full border rounded px-3 py-2" placeholder="Email" type="email" value={email} onChange={(e)=>setEmail(e.target.value)} />
        <input className="w-full border rounded px-3 py-2" placeholder="Password" type="password" value={password} onChange={(e)=>setPassword(e.target.value)} />
        <button disabled={loading} className="w-full bg-teal-600 text-white rounded px-3 py-2 disabled:opacity-50">{loading ? 'Signing in...' : 'Sign In'}</button>
        <button type="button" className="w-full text-sm text-gray-600" onClick={()=>navigate('/admin/signup')}>Create admin account</button>
        <button type="button" className="w-full text-sm text-gray-600" onClick={()=>navigate('/')}>Back to site</button>
      </form>
    </div>
  );
}

export default AdminLogin;

