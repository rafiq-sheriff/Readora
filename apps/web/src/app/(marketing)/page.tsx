import { FeaturesBento } from '@/components/marketing/features-bento';
import { FinalCtaSection } from '@/components/marketing/final-cta';
import { MarketingFooter } from '@/components/marketing/footer';
import { HeroSection } from '@/components/marketing/hero-section';
import { MarketingNavbar } from '@/components/marketing/navbar';
import { PrivacySection } from '@/components/marketing/privacy-section';
import { ProductShowcase } from '@/components/marketing/product-showcase';
import { TrustStrip } from '@/components/marketing/trust-strip';
import { UseCasesSection } from '@/components/marketing/use-cases-section';
import { WorkflowSection } from '@/components/marketing/workflow-section';

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-[#050507] text-[#F8F7FC]">
      <MarketingNavbar />
      <main>
        <HeroSection />
        <TrustStrip />
        <FeaturesBento />
        <ProductShowcase />
        <WorkflowSection />
        <UseCasesSection />
        <PrivacySection />
        <FinalCtaSection />
      </main>
      <MarketingFooter />
    </div>
  );
}
