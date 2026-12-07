import { Link } from '@/lib/router-compat'
import { motion } from 'framer-motion'
import { createProjectUrl } from '@/lib/project-url'

export default function CaseStudies({ projects = [] }) {
  return (
    <section className="py-12 md:py-16 lg:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <span className="inline-block text-[#0D6D63] font-medium text-xs uppercase tracking-wider mb-2">Case Studies</span>
          <h2 className="text-xl md:text-2xl lg:text-3xl font-bold text-[#0F172A]">The projects and the thinking behind them</h2>
          <p className="text-sm text-[#475569] max-w-2xl mx-auto mt-3">See the challenges behind selected projects, how we approached them, and the results they achieved.</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((p, i) => (
            <motion.div whileHover={{ scale: 1.03 }} key={p.id} className="card-modern overflow-hidden">
              <div className="relative">
                <div className="h-44 bg-[#F8FAFC] flex items-center justify-center overflow-hidden">
                  {p.image ? (
                    <img src={p.image} alt={p.title} className="w-full h-full object-cover" loading="lazy" />
                  ) : null}
                </div>

                <div className="p-4">
                  <div className="text-xs text-[#0D6D63] font-medium uppercase tracking-wider mb-1">{p.category}</div>
                  <h3 className="text-sm md:text-base font-semibold text-[#0F172A] mb-2">{p.title}</h3>
                  <p className="text-xs text-[#64748B] mb-3 line-clamp-3">{p.shortDescription || p.description}</p>
                  <Link href={createProjectUrl(p)} className="inline-flex items-center gap-2 text-sm font-medium text-[#0D6D63]">Explore the project</Link>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
