import { useLocation, useNavigate } from 'react-router-dom';
import { Card, Button } from '../../components/ui.jsx';
import { Mail, ArrowRight } from 'lucide-react';

export default function VerifyEmail() {
  const { state } = useLocation();
  const nav = useNavigate();

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <Card className="w-full max-w-md text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-100">
          <Mail className="h-7 w-7 text-brand-600" />
        </div>
        <h1 className="text-xl font-semibold text-slate-900">Check your inbox</h1>
        <p className="mt-2 text-sm text-slate-600">
          We've sent a confirmation link to <br />
          <span className="font-medium text-slate-900">{state?.email || 'your email address'}</span>
        </p>
        <p className="mt-4 text-sm text-slate-500">
          Click the link in the email to verify your account and start your free trial.
        </p>
        
        <div className="mt-6 space-y-3">
          <Button className="w-full" onClick={() => nav('/signin')}>
            Go to Sign In <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
          <p className="text-xs text-slate-400">
            Didn't get the email? Check your spam folder.
          </p>
        </div>
      </Card>
    </div>
  );
}