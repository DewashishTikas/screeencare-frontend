import dynamic from "next/dynamic";
import Footer from "./_components/Footer";
import HowItWorks from "./_components/HowItWorks";
import DeviceCompatibility from "./_components/DeviceCompatibility";
import ProductCategories from "./_components/ProductCategories";
import HeroSection from "./_components/HeroSection";
import OfferModal from "./_components/OfferModal";

const CustomerDeckVideo = dynamic(() => import("./_components/CustomerDeckVideo"), {
  loading: () => <div className="h-96 bg-white" />,
});

const TestimonialsMarquee = dynamic(() => import("./_components/TestimonialsMarquee"), {
  loading: () => <div className="h-80 bg-gray-50" />,
});

export default function Home() {
  return (
    <main className="bg-gray-50">
      <OfferModal />
      <HeroSection />
      <ProductCategories />
      <DeviceCompatibility />
      <HowItWorks />
      <CustomerDeckVideo />
      <TestimonialsMarquee />
      <Footer />
    </main>
  );
}
