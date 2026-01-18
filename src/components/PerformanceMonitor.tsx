import { useEffect } from 'react';
import { onCLS, onINP, onFCP, onLCP, onTTFB, type Metric } from 'web-vitals';

/**
 * Performance monitoring component
 * Reports Core Web Vitals to console in development
 */
const PerformanceMonitor = () => {
  useEffect(() => {
    // Only run in development or when explicitly enabled
    if (import.meta.env.PROD) return;

    const logMetric = (metric: Metric) => {
      const rating = metric.rating;
      const color = rating === 'good' ? '#0cce6b' : rating === 'needs-improvement' ? '#ffa400' : '#ff4e42';
      console.log(
        `%c${metric.name}: ${metric.value.toFixed(2)}ms (${rating})`,
        `color: ${color}; font-weight: bold;`
      );
    };

    // Core Web Vitals
    onCLS(logMetric);
    onINP(logMetric);
    onFCP(logMetric);
    onLCP(logMetric);
    onTTFB(logMetric);
  }, []);

  return null;
};

export default PerformanceMonitor;
