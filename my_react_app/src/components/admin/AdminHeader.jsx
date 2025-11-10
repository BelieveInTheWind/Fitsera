import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext.jsx';

function AdminHeader() {
  const { admin, adminLogout } = useAdmin();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const navigate = useNavigate();
  return (
    <header className="bg-white border-b border-gray-200 h-16 fixed top-0 left-64 right-0 z-10">
      <div className="h-full px-6 flex items-center justify-between">
        <div className="font-semibold">Admin</div>
        <div className="relative">
          <button onClick={() => setShowUserMenu(!showUserMenu)} className="px-3 py-2 border rounded-lg">
            {admin?.brandName || admin?.fullName || 'Admin'}
          </button>
          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
              <button
                onClick={async () => {
                  try {
                    await adminLogout();
                  } finally {
                    navigate('/admin/login');
                  }
                }}
                className="w-full text-left px-4 py-3 hover:bg-gray-100 text-sm text-gray-700 rounded-lg"
              >
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default AdminHeader;
