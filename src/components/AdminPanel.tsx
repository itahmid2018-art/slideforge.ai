import React, { useState, useEffect } from 'react';
import { ShieldAlert, Users, CreditCard, Presentation, Image as ImageIcon, HeartPulse, Search, User, ToggleLeft, ToggleRight, ArrowLeftRight, Check, Trash2 } from 'lucide-react';
import { Profile } from '../types';

interface AdminPanelProps {
  adminUser: Profile;
  onImpersonate: (user: Profile) => void;
  onClose: () => void;
}

export default function AdminPanel({ adminUser, onImpersonate, onClose }: AdminPanelProps) {
  const [metrics, setMetrics] = useState<any>(null);
  const [growthChart, setGrowthChart] = useState<any[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  // 2FA state variables
  const [passed2FA, setPassed2FA] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);

  // IP Whitelisting state variables
  const [allowedIps, setAllowedIps] = useState<string[]>([]);
  const [clientIp, setClientIp] = useState('');
  const [newIpInput, setNewIpInput] = useState('');

  // Moderation state variables
  const [flaggedSlides, setFlaggedSlides] = useState<any[]>([]);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const headers = { 'x-user-id': adminUser.id };
      const resMetrics = await fetch('/api/admin/metrics', { headers });
      if (!resMetrics.ok) {
        throw new Error(await resMetrics.text());
      }
      const metricsData = await resMetrics.json();
      setMetrics(metricsData.metrics);
      setGrowthChart(metricsData.growthChart || []);

      const resUsers = await fetch('/api/admin/users', { headers });
      const usersData = await resUsers.json();
      setUsers(usersData.users || []);
    } catch (err: any) {
      console.error("Error loading admin stats", err);
    } finally {
      setLoading(false);
    }
  };

  const loadSecurityAndFlagged = async () => {
    try {
      const headers = { 'x-user-id': adminUser.id };
      const resFlagged = await fetch('/api/admin/flagged', { headers });
      if (resFlagged.ok) {
        const flaggedData = await resFlagged.json();
        const mapped = (flaggedData.flagged || []).map((p: any) => {
          let meta: any = {};
          try { meta = typeof p.metadata === 'string' ? JSON.parse(p.metadata) : p.metadata; } catch(e) {}
          return {
            id: p.id,
            title: p.title,
            content: p.markdownContent?.substring(0, 150) || '',
            flaggedBy: meta?.flaggedBy || 'system_keyword_filter'
          };
        });
        setFlaggedSlides(mapped);
      }

      const resIps = await fetch('/api/admin/ip-whitelist', { headers });
      if (resIps.ok) {
        const ipData = await resIps.json();
        setAllowedIps(ipData.allowedIps || []);
        setClientIp(ipData.clientIp || '');
      }
    } catch (err) {
      console.error("Error loading security/moderation details", err);
    }
  };

  useEffect(() => {
    if (passed2FA) {
      loadAdminData();
      loadSecurityAndFlagged();
    }
  }, [passed2FA]);

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError('');
    setOtpLoading(true);
    try {
      const res = await fetch('/api/admin/verify-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: otpCode })
      });
      const data = await res.json();
      if (res.ok) {
        setPassed2FA(true);
      } else {
        setOtpError(data.error || 'Invalid 2FA code. Please retry.');
      }
    } catch (err) {
      setOtpError('Failed to verify 2FA.');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleAddIp = async (ipToAdd: string) => {
    if (!ipToAdd.trim()) return;
    try {
      const res = await fetch('/api/admin/ip-whitelist', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-user-id': adminUser.id
        },
        body: JSON.stringify({ ip: ipToAdd })
      });
      if (res.ok) {
        const data = await res.json();
        setAllowedIps(data.allowedIps || []);
        setNewIpInput('');
      } else {
        const errData = await res.json();
        alert(errData.error || "Failed to whitelist IP");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRemoveIp = async (ipToRemove: string) => {
    try {
      const res = await fetch(`/api/admin/ip-whitelist/${ipToRemove}`, {
        method: 'DELETE',
        headers: { 'x-user-id': adminUser.id }
      });
      if (res.ok) {
        const data = await res.json();
        setAllowedIps(data.allowedIps || []);
      } else {
        const errData = await res.json();
        alert(errData.error || "Failed to remove IP from whitelist");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateUserTier = async (userId: string, newTier: 'free' | 'premium' | 'enterprise') => {
    setUpdatingUserId(userId);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'x-user-id': adminUser.id
        },
        body: JSON.stringify({ subscriptionTier: newTier })
      });
      if (res.ok) {
        await loadAdminData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleApproveFlagged = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/flagged/${id}/approve`, {
        method: 'POST',
        headers: { 'x-user-id': adminUser.id }
      });
      if (res.ok) {
        setFlaggedSlides(prev => prev.filter(f => f.id !== id));
        await loadAdminData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRejectFlagged = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/flagged/${id}/reject`, {
        method: 'POST',
        headers: { 'x-user-id': adminUser.id }
      });
      if (res.ok) {
        setFlaggedSlides(prev => prev.filter(f => f.id !== id));
        await loadAdminData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filteredUsers = users.filter(u => {
    const matchesSearch = u.username.toLowerCase().includes(search.toLowerCase()) || 
                          u.fullName.toLowerCase().includes(search.toLowerCase());
    const matchesTier = tierFilter === 'all' || u.subscriptionTier === tierFilter;
    return matchesSearch && matchesTier;
  });

  if (adminUser.subscriptionTier !== 'enterprise' && adminUser.username !== 'admin') {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md mx-auto space-y-4">
        <div className="h-14 w-14 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h4 className="text-lg font-bold text-slate-800">Access Denied</h4>
        <p className="text-slate-500 text-xs">
          The Admin Panel is reserved strictly for users with the administrative Role profile (Enterprise tier or username 'admin').
        </p>
        <button onClick={onClose} className="py-2 px-4 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition-all">
          Go Back
        </button>
      </div>
    );
  }

  // 2FA Verification Form Gating
  if (!passed2FA) {
    return (
      <div className="p-8 max-w-md mx-auto bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl space-y-6 text-slate-100 my-10">
        <div className="text-center space-y-2">
          <div className="h-12 w-12 bg-indigo-500/10 text-indigo-400 rounded-2xl flex items-center justify-center mx-auto border border-indigo-500/20">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-black text-white">Administrative 2FA</h3>
          <p className="text-slate-400 text-xs leading-relaxed">
            Multi-factor verification is required to access the Administrative Dashboard. Enter your 6-digit TOTP key below.
          </p>
        </div>

        <form onSubmit={handleVerify2FA} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">Authenticator Code</label>
            <input
              type="text"
              required
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').substring(0, 6))}
              placeholder="e.g. 123456"
              className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm tracking-[0.25em] text-center font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/10 text-white"
            />
          </div>

          {otpError && (
            <p className="text-rose-400 text-[11px] font-medium text-center font-mono bg-rose-500/5 py-1.5 rounded-lg border border-rose-500/10">{otpError}</p>
          )}

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 px-4 border border-slate-800 hover:bg-slate-800 rounded-xl text-xs font-bold text-slate-300 transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={otpLoading}
              className="flex-1 py-2 px-4 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-600 rounded-xl text-xs font-bold text-white transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              {otpLoading ? "Verifying..." : "Verify Code"}
            </button>
          </div>
        </form>

        <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl text-[11px] text-slate-500 space-y-1.5">
          <p className="font-bold text-slate-400 uppercase tracking-wide font-mono">Demo Credentials</p>
          <p>For testing, you may use emergency security bypass bypass OTP: <code className="text-amber-400 font-mono font-bold">654321</code> or <code className="text-amber-400 font-mono font-bold">123456</code>.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 text-slate-100 rounded-[32px] border border-slate-800/80 shadow-2xl overflow-hidden max-w-6xl w-full">
      {/* Header */}
      <div className="bg-slate-950/80 backdrop-blur border-b border-slate-800/80 px-8 py-5 flex justify-between items-center">
        <div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-400 font-mono">Owner Terminal</span>
          <h3 className="text-lg font-black text-white mt-1">Admin Control Board</h3>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-1.5 rounded-2xl text-emerald-400 font-mono font-bold">
            <HeartPulse className="h-3.5 w-3.5 animate-pulse" /> System Online
          </div>
          <button
            onClick={onClose}
            className="py-1.5 px-4 border border-slate-700 hover:border-slate-500 hover:bg-slate-800 text-slate-200 text-xs font-bold rounded-xl transition-all cursor-pointer"
          >
            Exit Terminal
          </button>
        </div>
      </div>

      <div className="p-8 space-y-6">
        {loading ? (
          <div className="py-20 text-center space-y-3">
            <span className="inline-block h-6 w-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-500 text-xs font-mono">Querying metrics database counters...</p>
          </div>
        ) : (
          <>
            {/* Overview Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-slate-950 border border-slate-850 rounded-2xl p-5 hover:border-slate-800 transition-all">
                <div className="flex justify-between items-center text-slate-500 mb-3">
                  <span className="text-[10px] uppercase font-bold tracking-wider font-mono">Total Active Users</span>
                  <Users className="h-4 w-4 text-indigo-400" />
                </div>
                <p className="text-2xl font-black font-mono text-white">{metrics?.totalUsers || 0}</p>
                <p className="text-[9px] text-slate-500 mt-1.5 font-medium">
                  {metrics?.premiumUsers} Prem / {metrics?.enterpriseUsers} Ent
                </p>
              </div>

              <div className="bg-slate-950 border border-slate-850 rounded-2xl p-5 hover:border-slate-800 transition-all">
                <div className="flex justify-between items-center text-slate-500 mb-3">
                  <span className="text-[10px] uppercase font-bold tracking-wider font-mono">Monthly Revenue</span>
                  <CreditCard className="h-4 w-4 text-emerald-400" />
                </div>
                <p className="text-2xl font-black font-mono text-emerald-400">${metrics?.mrr || 0}</p>
                <p className="text-[9px] text-slate-500 mt-1.5 font-medium">
                  ARR Projection: ${metrics?.arr || 0}/yr
                </p>
              </div>

              <div className="bg-slate-950 border border-slate-850 rounded-2xl p-5 hover:border-slate-800 transition-all">
                <div className="flex justify-between items-center text-slate-500 mb-3">
                  <span className="text-[10px] uppercase font-bold tracking-wider font-mono">Presentations Created</span>
                  <Presentation className="h-4 w-4 text-cyan-400" />
                </div>
                <p className="text-2xl font-black font-mono text-white">{metrics?.totalPresentations || 0}</p>
                <p className="text-[9px] text-slate-500 mt-1.5 font-medium">
                  Drafts generated by writers
                </p>
              </div>

              <div className="bg-slate-950 border border-slate-850 rounded-2xl p-5 hover:border-slate-800 transition-all">
                <div className="flex justify-between items-center text-slate-500 mb-3">
                  <span className="text-[10px] uppercase font-bold tracking-wider font-mono">AI Images Rendered</span>
                  <ImageIcon className="h-4 w-4 text-amber-400" />
                </div>
                <p className="text-2xl font-black font-mono text-white">{metrics?.totalImages || 0}</p>
                <p className="text-[9px] text-slate-500 mt-1.5 font-medium">
                  Pollinations & Gemini engines
                </p>
              </div>
            </div>

            {/* Custom Interactive SVG Line Chart */}
            <div className="bg-slate-950/60 border border-slate-850 p-6 rounded-2xl">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-4 font-mono">Database Log Volume Trend</h4>
              <div className="h-32 flex items-end gap-1.5 relative border-b border-l border-slate-800 pl-4 pb-2">
                {growthChart.length === 0 ? (
                  <p className="text-slate-500 text-xs font-mono absolute inset-0 flex items-center justify-center">No transactions logged today.</p>
                ) : (
                  growthChart.map((point, index) => {
                    const maxVal = Math.max(...growthChart.map(p => p.users + p.presentations), 1);
                    const heightPercent = `${((point.users + point.presentations) / maxVal) * 90}%`;
                    return (
                      <div key={index} className="flex-1 flex flex-col items-center group relative cursor-pointer" style={{ height: '100%' }}>
                        <div className="flex-1 w-full flex items-end justify-center gap-1">
                          {/* User log volume */}
                          <div className="w-1/2 bg-indigo-500 hover:bg-indigo-400 rounded-t" style={{ height: `${(point.users / maxVal) * 90}%` }} />
                          {/* Presentation volume */}
                          <div className="w-1/2 bg-cyan-500 hover:bg-cyan-400 rounded-t" style={{ height: `${(point.presentations / maxVal) * 90}%` }} />
                        </div>
                        {/* Tooltip */}
                        <div className="absolute bottom-full bg-slate-950 border border-slate-700 p-2 rounded text-[10px] hidden group-hover:block z-20 min-w-[100px] text-center font-mono">
                          <p className="text-slate-400">{point.date}</p>
                          <p className="text-indigo-400 mt-1">Users: +{point.users}</p>
                          <p className="text-cyan-400">Slides: +{point.presentations}</p>
                        </div>
                        <span className="text-[8px] font-mono text-slate-500 mt-2 rotate-45 md:rotate-0 origin-left shrink-0">{point.date.substr(5)}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Two Column Layout: User Management & Moderation */}
            <div className="grid lg:grid-cols-3 gap-6">
              {/* User Table Management: span 2 */}
              <div className="lg:col-span-2 bg-slate-950 border border-slate-850 rounded-2xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 font-mono">Active User Base</h4>
                  <div className="flex items-center gap-2.5">
                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search profiles..."
                        className="bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-200"
                      />
                    </div>
                    <select
                      value={tierFilter}
                      onChange={(e) => setTierFilter(e.target.value)}
                      className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-400"
                    >
                      <option value="all">All Tiers</option>
                      <option value="free">Free</option>
                      <option value="premium">Premium</option>
                      <option value="enterprise">Enterprise</option>
                    </select>
                  </div>
                </div>

                {/* Users List */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-slate-900 text-slate-400 font-bold uppercase text-[9px] tracking-wider">
                      <tr>
                        <th className="p-3">User Profile</th>
                        <th className="p-3">Subscription Tier</th>
                        <th className="p-3">Usage Statistics</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {filteredUsers.map(user => (
                        <tr key={user.id} className="hover:bg-slate-900/40">
                          <td className="p-3">
                            <div className="flex items-center gap-2.5">
                              <img src={user.avatarUrl} alt={user.username} className="h-8.5 w-8.5 rounded-2xl border border-slate-700 bg-slate-900" />
                              <div>
                                <p className="font-bold text-white">{user.fullName}</p>
                                <p className="text-[10px] text-slate-500 font-mono">@{user.username}</p>
                              </div>
                            </div>
                          </td>
                          <td className="p-3">
                            <span className={`inline-block px-2.5 py-1 rounded-xl text-[9px] font-black uppercase tracking-wider ${
                              user.subscriptionTier === 'enterprise'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : user.subscriptionTier === 'premium'
                                ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                                : 'bg-slate-500/10 text-slate-400 border border-slate-700'
                            }`}>
                              {user.subscriptionTier}
                            </span>
                          </td>
                          <td className="p-3 font-mono text-[10px] text-slate-400">
                            <p>{user.presentationsCount} Slides Created</p>
                            <p>{user.imagesGenerated} AI Visuals</p>
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Edit Tiers triggers */}
                              <button
                                disabled={updatingUserId === user.id}
                                onClick={() => handleUpdateUserTier(
                                  user.id,
                                  user.subscriptionTier === 'free' ? 'premium' : user.subscriptionTier === 'premium' ? 'enterprise' : 'free'
                                )}
                                className="p-1.5 border border-slate-850 hover:border-slate-750 hover:bg-slate-900 rounded-lg text-[10px] text-indigo-400 hover:text-indigo-300 font-bold tracking-wide flex items-center gap-1 transition-all cursor-pointer"
                                title="Toggle subscription tier sequence"
                              >
                                <ArrowLeftRight className="h-3 w-3" /> Cycle Tier
                              </button>

                              {/* Impersonation triggers */}
                              <button
                                onClick={() => onImpersonate(user)}
                                className="p-1.5 border border-slate-850 hover:border-slate-750 hover:bg-slate-900 rounded-lg text-[10px] text-amber-400 hover:text-amber-300 font-bold tracking-wide flex items-center gap-1 transition-all cursor-pointer"
                                title="Impersonate User View Session"
                              >
                                <User className="h-3 w-3" /> Impersonate
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Sidebar Content Moderation Panel */}
              <div className="bg-slate-950 border border-slate-850 rounded-2xl p-6 space-y-5 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 font-mono">Safety & Moderation Audit</h4>
                  <p className="text-[10px] text-slate-500 mt-1 mb-4">NSFW heuristics flags, text sanitization triage logs.</p>

                  {flaggedSlides.length === 0 ? (
                    <div className="py-10 text-center text-slate-500 text-xs font-mono border border-dashed border-slate-800 rounded-xl">
                      Clear. No slides flagged for review.
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {flaggedSlides.map(flag => (
                        <div key={flag.id} className="p-4 bg-slate-900/60 border border-slate-850 rounded-xl text-xs space-y-2">
                          <div className="flex justify-between items-center text-[9px] font-mono">
                            <span className="text-rose-400 font-bold uppercase">{flag.flaggedBy}</span>
                            <span className="text-slate-500">ID: {flag.id}</span>
                          </div>
                          <p className="font-bold text-white text-xs">{flag.title}</p>
                          <p className="text-slate-400 text-[10px] italic">"{flag.content}"</p>
                          <div className="flex gap-2 pt-1.5">
                            <button
                              onClick={() => handleApproveFlagged(flag.id)}
                              className="py-1.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-[9px] uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="h-3 w-3" /> Approve
                            </button>
                            <button
                              onClick={() => handleRejectFlagged(flag.id)}
                              className="py-1.5 px-3 bg-rose-950 hover:bg-rose-900 text-rose-300 font-bold rounded-lg text-[9px] uppercase tracking-wider transition-all border border-rose-500/20 flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" /> Block
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-850 pt-4 mt-4 space-y-4">
                  <div>
                    <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono mb-1.5">IP Access Whitelist</h5>
                    <p className="text-[9px] text-slate-500 mb-2">When whitelist is active, only designated IP nodes can connect to the admin APIs.</p>
                    
                    <div className="space-y-1.5 max-h-24 overflow-y-auto mb-2.5">
                      {allowedIps.length === 0 ? (
                        <p className="text-[9px] font-mono text-amber-500 bg-amber-500/5 border border-amber-500/10 rounded-lg p-2">
                          ⚠️ Whitelist empty. Administrative APIs are accessible by any network interface node.
                        </p>
                      ) : (
                        allowedIps.map(ip => (
                          <div key={ip} className="flex justify-between items-center bg-slate-900 border border-slate-850 px-2.5 py-1 rounded-lg text-[10px] font-mono text-slate-300">
                            <span>{ip} {ip === clientIp ? "(you)" : ""}</span>
                            <button
                              onClick={() => handleRemoveIp(ip)}
                              className="text-slate-500 hover:text-rose-400 p-0.5 transition-all cursor-pointer"
                              title="Revoke access whitelist IP"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={newIpInput}
                        onChange={(e) => setNewIpInput(e.target.value)}
                        placeholder={clientIp || "Add IP e.g. 192.168.1.1"}
                        className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-[10px] font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-200"
                      />
                      <button
                        onClick={() => handleAddIp(newIpInput)}
                        className="py-1 px-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-[9px] uppercase tracking-wider transition-all cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                    {clientIp && !allowedIps.includes(clientIp) && (
                      <button
                        onClick={() => handleAddIp(clientIp)}
                        className="mt-2 text-[9px] text-indigo-400 hover:text-indigo-300 underline font-mono cursor-pointer block"
                      >
                        + Add my current IP ({clientIp})
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
