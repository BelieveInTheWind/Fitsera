import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext.jsx';

function AdminSignup() {
  const navigate = useNavigate();
  const { adminSignup } = useAdmin();
  const [adminName, setAdminName] = useState('');
  const [email, setEmail] = useState('');
  const [brandName, setBrandName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!adminName || !email || !brandName || !password || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    const res = await adminSignup({ adminName, email, brandName, password });
    setLoading(false);
    if (res.success) navigate('/admin');
    else setError(res.message || 'Signup failed');
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
      <form onSubmit={submit} className="bg-white p-6 rounded border w-full max-w-sm space-y-3">
        <h1 className="text-xl font-semibold">Create Admin Account</h1>
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <input className="w-full border rounded px-3 py-2" placeholder="Admin name" value={adminName} onChange={(e)=>setAdminName(e.target.value)} />
        <input className="w-full border rounded px-3 py-2" placeholder="Email" type="email" value={email} onChange={(e)=>setEmail(e.target.value)} />
        <input className="w-full border rounded px-3 py-2" placeholder="Brand name" value={brandName} onChange={(e)=>setBrandName(e.target.value)} />
        <input className="w-full border rounded px-3 py-2" placeholder="Password" type="password" value={password} onChange={(e)=>setPassword(e.target.value)} />
        <input className="w-full border rounded px-3 py-2" placeholder="Confirm password" type="password" value={confirmPassword} onChange={(e)=>setConfirmPassword(e.target.value)} />
        <button disabled={loading} className="w-full bg-teal-600 text-white rounded px-3 py-2 disabled:opacity-50">{loading ? 'Creating...' : 'Create Account'}</button>
        <button type="button" className="w-full text-sm text-gray-600" onClick={()=>navigate('/admin/login')}>Sign in instead</button>
        <button type="button" className="w-full text-sm text-gray-600" onClick={()=>navigate('/')}>Back to site</button>
      </form>
    </div>
  );
}

export default AdminSignup;

