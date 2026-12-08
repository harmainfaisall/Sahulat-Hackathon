import { useNavigate } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-3xl px-4 py-20">
      <EmptyState
        icon={<Compass className="h-8 w-8" />}
        title="Page not found"
        description="The Sahulat route you requested doesn't exist or may have moved."
        action={
          <div className="flex flex-wrap gap-3 justify-center">
            <Button onClick={() => navigate('/')}>Go to Homepage</Button>
            <Button variant="outline" onClick={() => navigate('/services')}>
              Explore Services
            </Button>
          </div>
        }
      />
    </div>
  );
}
