import { BookingWizard } from '@/components/booking/BookingWizard';
import { PageHeader } from '@/components/common/PageHeader';

export function CustomerBookPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Book a Sahulat Specialist"
        subtitle="Complete the 8-step guided booking flow with upfront PKR pricing."
        breadcrumbs={[
          { label: 'Customer', to: '/customer' },
          { label: 'Services', to: '/customer/services' },
          { label: 'Book Service' },
        ]}
      />
      <BookingWizard />
    </div>
  );
}
