import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { useOrg } from '../../context/OrgContext.jsx';
import { Card, Button, Input, Select, Modal, Table, Badge } from '../../components/ui.jsx';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { UserPlus } from 'lucide-react';
import { friendlyError } from '@/lib/errors.js';

export default function Team() {
  const { org, membership } = useOrg();
  const [members, setMembers] = useState([]);
  const [modal, setModal] = useState(false);
  const canManage = membership?.role === 'owner' || membership?.role === 'admin';

  const load = async () => {
    const { data } = await supabase.from('organization_members').select('*, profiles(full_name)').eq('org_id', org.id);
    setMembers(data || []);
  };
  useEffect(() => { if (org) load(); }, [org]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div><h3 className="font-semibold">Team members</h3><p className="text-sm text-slate-500">{members.length} members</p></div>
        {canManage && <Button onClick={() => setModal(true)}><UserPlus className="h-4 w-4" /> Invite</Button>}
      </div>
      <Card>
        <Table
          columns={[
            { key: 'name', label: 'Name', render: r => r.profiles?.full_name || r.user_id },
            { key: 'role', label: 'Role', render: r => <Badge tone={r.role === 'owner' ? 'purple' : r.role === 'admin' ? 'blue' : 'slate'}>{r.role}</Badge> },
            { key: 'joined', label: 'Joined', render: r => new Date(r.joined_at).toLocaleDateString() }
          ]}
          rows={members}
        />
      </Card>
      <InviteModal open={modal} onClose={() => setModal(false)} onInvited={load} />
    </div>
  );
}

function InviteModal({ open, onClose, onInvited }) {
  const { org } = useOrg();
  const { register, handleSubmit, reset } = useForm({ defaultValues: { email: '', role: 'staff' } });
  const [loading, setLoading] = useState(false);

  const onSubmit = async (data) => {
    setLoading(true);
    const token = crypto.randomUUID();
    const { error } = await supabase.from('org_invites').insert({
      org_id: org.id, email: data.email, role: data.role, token,
      expires_at: new Date(Date.now() + 7 * 86400000).toISOString()
    });
    setLoading(false);
    if (error) return toast.error(friendlyError($1));
    toast.success('Invite created.');
    reset(); onClose(); onInvited();
  };

  return (
    <Modal open={open} onClose={onClose} title="Invite team member"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button form="inv-form" type="submit" loading={loading}>Send invite</Button></>}>
      <form id="inv-form" onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
        <Input label="Email" type="email" {...register('email', { required: true })} />
        <Select label="Role" {...register('role')}>
          <option value="staff">Staff</option><option value="admin">Admin</option>
        </Select>
      </form>
    </Modal>
  );
}