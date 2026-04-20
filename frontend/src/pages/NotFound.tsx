import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { HiHome } from "react-icons/hi";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-background">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center px-4"
        >
          <div className="congo-stripe w-24 mx-auto mb-6 rounded-full" />
          <h1 className="text-8xl lg:text-9xl font-heading font-bold text-gradient mb-4">404</h1>
        <h2 className="text-2xl lg:text-3xl font-heading font-bold text-foreground mb-4">Page Not Found</h2>
        <p className="text-muted-foreground max-w-md mx-auto mb-8">
          Sorry, the page you are looking for does not exist or has been moved.
        </p>
        <Link to="/">
          <Button variant="hero" size="lg">
            <HiHome className="w-5 h-5 mr-2" />
            Back to Home
          </Button>
        </Link>
      </motion.div>
    </div>
  );
};

export default NotFound;
