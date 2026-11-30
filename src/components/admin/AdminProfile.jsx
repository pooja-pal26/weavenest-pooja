import React from 'react';

export default function AdminProfile({ user, rawProfile, loading }) {
  const fullName = rawProfile?.full_name || user?.name || '—';
  const email = rawProfile?.email || user?.email || '—';
  const phone = rawProfile?.phone || user?.phone || 'Not provided';
  const role = (rawProfile?.role || user?.role || 'customer').toUpperCase();
  const status = rawProfile?.is_active === false ? 'Inactive' : 'Active';

  const rows = [
    { label: 'Name', value: fullName },
    { label: 'User ID', value: rawProfile?.user_id || user?.id || '—' },
    { label: 'Email', value: email },
    { label: 'Phone', value: phone },
    { label: 'Role', value: role },
    { label: 'Account Status', value: status },
  ];

  if (loading) {
    return <p className="admin-loading-note">Loading admin profile from PostgreSQL...</p>;
  }

  return (
    <div className="admin-profile-table-wrap">
      <table className="admin-profile-table">
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th>{row.label}</th>
              <td>{row.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
