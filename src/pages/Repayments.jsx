function RepaymentModal({ open, onClose, onSaved, customers, loans, selectedCustomer, setSelectedCustomer, loadLoans, customerBalance, org }) {
  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm();
  const [loading, setLoading] = useState(false);

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const { error } = await supabase.from('repayments').insert({
        org_id: org.id,
        loan_id: data.loan_id,
        amount: Number(data.amount),
        method: data.method,
        reference: data.reference || null,
        recorded_by: (await supabase.auth.getUser()).data.user?.id
      });
      if (error) throw error;
      toast.success('Repayment recorded.');
      reset();
      setSelectedCustomer('');
      onSaved();
    } catch (e) {
      toast.error(friendlyError(e, 'Could not record repayment.'));
    }
    setLoading(false);
  };

  const handleCustomerChange = (e) => {
    const customerId = e.target.value;
    setSelectedCustomer(customerId);
    loadLoans(customerId);
    reset({ loan_id: '', amount: '', method: 'cash', reference: '', notes: '' });
  };

  const handleClose = () => {
    reset();
    setSelectedCustomer('');
    onClose();
  };

  return (
    <Modal open={open} onClose={handleClose} title="Record Repayment" size="md"
      footer={<><Button variant="secondary" onClick={handleClose}>Cancel</Button><Button form="repay-form" type="submit" loading={loading}>Save</Button></>}>
      <form id="repay-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Select label="Customer" {...register('customer_id', { required: 'Required' })} error={errors.customer_id?.message} onChange={handleCustomerChange} value={selectedCustomer}>
          <option value="">Select customer…</option>
          {customers.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
        </Select>

        {selectedCustomer && (
          <div className="rounded-lg bg-brand-50 p-3 flex items-center gap-3">
            <Wallet className="h-5 w-5 text-brand-600" />
            <div>
              <div className="text-xs text-slate-500">Total Outstanding Balance</div>
              <div className="text-lg font-bold text-brand-700">{kina(customerBalance)}</div>
            </div>
          </div>
        )}

        <Select label="Loan" {...register('loan_id', { required: 'Required' })} error={errors.loan_id?.message} disabled={!selectedCustomer}>
          <option value="">Select loan…</option>
          {loans.map(l => (
            <option key={l.id} value={l.id}>
              {l.loan_number} — Balance: {kina(l.balance)} (Due: {shortDate(l.due_date)})
            </option>
          ))}
        </Select>

        <Input label="Amount (PGK)" type="number" step="0.01" {...register('amount', { required: 'Required', min: 0.01 })} error={errors.amount?.message} placeholder={customerBalance > 0 ? `e.g. ${customerBalance.toFixed(2)}` : ''} />

        <Select label="Method" {...register('method', { required: 'Required' })}>
          <option value="cash">Cash</option>
          <option value="bsp_transfer">BSP Transfer</option>
          <option value="credit_bank_transfer">Credit Bank Transfer</option>
          <option value="kina_transfer">Kina Bank Transfer</option>
          <option value="other">Other</option>
        </Select>

        <Input label="Reference / Receipt #" {...register('reference')} placeholder="e.g. bank transfer reference" />

        <Textarea label="Notes (optional)" {...register('notes')} />
      </form>
    </Modal>
  );
}