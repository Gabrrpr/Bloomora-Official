import { AlertTriangle } from 'lucide-react-native';

import { PaymentResultScreen } from '@/components/payment-result-screen';
import { theme } from '@/constants/theme';

export default function PaymentFailedScreen() {
  return (
    <PaymentResultScreen
      body="PayMongo could not complete this payment. Check your GCash, card, or QR Ph details and available balance, then try checkout again. Check My Orders first if you are unsure whether a payment went through."
      icon={AlertTriangle}
      iconColor={theme.colors.danger}
      title="Payment failed"
    />
  );
}
