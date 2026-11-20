import FeedbackMarquee from "../components/ui/Marquee-card";

const Feedback = () => {
  return (
    <>
      <section
        id="reviews"
        className="bg-neutral-950 px-4 py-12 md:px-8 lg:py-16"
      >
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="Secondary-Font mb-6">
            <h2 className="text-3xl font-bold sm:text-4xl lg:text-5xl">
              Reviews
            </h2>
            <div className="text-base sm:text-lg lg:text-xl">
              Discover what makes us exceptional.
            </div>
          </div>
        </div>
      </section>
      <FeedbackMarquee />
    </>
  );
};

export default Feedback;
