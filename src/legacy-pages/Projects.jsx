'use client'

import { useState, useEffect, useRef } from 'react'
import { Link } from '@/lib/router-compat'
import { FiArrowRight, FiLayers, FiGlobe, FiSmartphone, FiShoppingBag, FiGrid, FiX, FiImage, FiBox, FiClock, FiExternalLink, FiGithub, FiMenu } from 'react-icons/fi'
import { Card, SectionHeading } from '../components/Button'
import api from '../services/api'
import SEO from '../components/SEO'

const categories = [
  { name: 'All', icon: FiGrid },
  { name: 'Website Design', icon: FiGlobe },
  { name: 'Web Applications', icon: FiLayers },
  { name: 'E-commerce Development', icon: FiShoppingBag },
  { name: 'Mobile Apps', icon: FiSmartphone },
  { name: 'Logo Design', icon: FiImage },
  { name: 'Flyer Design', icon: FiBox },
]

function FadeIn({ children, delay = 0, className = '' }) {
  const ref = useRef(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTimeout(() => {
            ref.current?.classList.add('animate-slide-up')
          }, delay)
        }
      },
      { threshold: 0.1 }
    )

    if (ref.current) {
      observer.observe(ref.current)
    }

    return () => observer.disconnect()
  }, [delay])

  return (
    <div ref={ref} className={`opacity-0 ${className}`}>
      {children}
    </div>
  )
}

export default function Projects() {
  const [activeCategory, setActiveCategory] = useState('All')
  const [selectedProject, setSelectedProject] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [managedProjects, setManagedProjects] = useState([])
  const [isLoadingProjects, setIsLoadingProjects] = useState(true)
  const [projectLoadError, setProjectLoadError] = useState('')

  useEffect(() => {
    let isCurrent = true
    api.get('/projects')
      .then(({ data }) => {
        if (!Array.isArray(data?.data)) {
          throw new Error('The projects response was not a list.')
        }
        if (isCurrent) setManagedProjects(data.data)
      })
      .catch((error) => {
        console.error('Failed to load published projects:', error)
        if (isCurrent) {
          setProjectLoadError('Projects are temporarily unavailable. Please try again later.')
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoadingProjects(false)
      })

    return () => {
      isCurrent = false
    }
  }, [])

  const allProjects = managedProjects
  const filteredProjects = activeCategory === 'All'
    ? allProjects
    : allProjects.filter(project => project.category === activeCategory)

  return (
    <>
      <SEO 
        title="Web Design & Software Projects | DCintelix Rwanda"
        description="Explore websites, web applications, e-commerce platforms, and mobile apps built by DCintelix for businesses and organizations."
        keywords="portfolio, web development projects, case studies, CoRoute, OldFox, TraumaHelp, custom websites"
        url="https://www.dcintelix.rw/projects"
      />
      <div className="pt-16">
      {/* Page Header */}
      <section className="bg-gradient-to-b from-[#F8FAFC] to-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <span className="inline-block text-[#0D6D63] font-medium text-sm uppercase tracking-wider mb-4">
              Our Work
            </span>
            <h1 className="text-4xl md:text-5xl font-bold text-[#0F172A] mb-6">
              Our Projects
            </h1>
            <p className="text-lg text-[#475569] max-w-2xl">
              Explore a selection of websites, apps, and digital platforms we’ve built to meet each client’s needs.
            </p>
            <div className="mt-4 text-sm text-[#64748B]">
              <em>Looking for a website? Landing page projects start at RWF 200,000. Contact us to discuss your requirements and get a tailored quote.</em>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Filter Section */}
      <section className="py-8 bg-white border-b border-[#E2E8F0] sticky top-16 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Mobile hamburger - visible only on small screens */}
              <button
                onClick={() => setMenuOpen(true)}
                className="sm:hidden p-2 rounded-md text-[#0F172A] hover:bg-[#F1F5F9]"
                aria-label="Open categories"
              >
                <FiMenu className="w-6 h-6" />
              </button>

              {/* Desktop category buttons (hidden on small screens) */}
              <div className="hidden sm:flex flex-wrap gap-3">
                {categories.map((category) => (
                  <button
                    key={category.name}
                    onClick={() => setActiveCategory(category.name)}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium transition-all duration-200 ${
                      activeCategory === category.name
                        ? 'bg-[#0D6D63] text-white shadow-lg shadow-[#0D6D63]/20'
                        : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0F172A]'
                    }`}
                  >
                    <category.icon className="w-4 h-4" />
                    {category.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Mobile slide-in menu */}
          <div
            className={`fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 ${menuOpen ? 'translate-x-0' : '-translate-x-full'} w-[80%] max-w-[320px] bg-white shadow-lg p-4 rounded-r-xl sm:hidden`}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm font-semibold text-[#0F172A]">Categories</div>
              <button
                onClick={() => setMenuOpen(false)}
                className="p-2 rounded-md text-[#475569] hover:bg-[#F1F5F9]"
                aria-label="Close categories"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex flex-col gap-2">
              {categories.map((category) => (
                <button
                  key={category.name}
                  onClick={() => { setActiveCategory(category.name); setMenuOpen(false); }}
                  className={`w-full text-left inline-flex items-center gap-3 px-4 py-2 rounded-lg transition-all duration-150 ${
                    activeCategory === category.name
                      ? 'bg-[#0D6D63] text-white'
                      : 'bg-[#F8FAFC] text-[#0F172A] hover:bg-[#E2E8F0]'
                  }`}
                >
                  <category.icon className="w-5 h-5" />
                  <span className="text-sm font-medium">{category.name}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* Overlay for mobile menu */}
          {menuOpen && (
            <div
              className="fixed inset-0 bg-black/30 z-40 sm:hidden"
              onClick={() => setMenuOpen(false)}
              aria-hidden="true"
            ></div>
          )}
        </div>
      </section>

      {/* Projects Grid */}
      <section className="py-20 lg:py-28 bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {projectLoadError && (
            <p role="status" className="mb-6 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm text-[#475569]">
              {projectLoadError}
            </p>
          )}
          {isLoadingProjects ? (
            <p role="status" className="py-16 text-center text-sm text-[#64748B]">Loading projects...</p>
          ) : filteredProjects.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProjects.map((project, index) => {
                // build image prop: for comingSoon show overlay on top of image
                const imageProp = project.comingSoon && typeof project.image === 'string' ? (
                  <>
                    {project.image.startsWith('http') ? (
                      <img src={project.image} alt={project.title} className="w-full h-full object-cover" />
                    ) : (
                      <img src={project.image} alt={project.title} className="w-full h-full object-cover" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-br from-[#0D6D63]/30 to-[#0D6D63]/30 flex flex-col items-center justify-center">
                      <span className="text-3xl font-bold text-white/90 mb-2">{project.title}</span>
                      <span className="px-4 py-1.5 bg-white/20 backdrop-blur-sm text-white text-sm font-medium rounded-full">Coming Soon</span>
                    </div>
                  </>
                ) : !project.image || project.image === 'karykelly' ? (
                  <FiLayers className="w-16 h-16 text-[#0D6D63]/30" />
                ) : (
                  project.image
                )

                return (
                  <FadeIn key={project.id} delay={index * 100}>
                    <Card image={imageProp} imageAlt={project.title} badge={project.category} className="h-full flex flex-col overflow-hidden group" padding="md">
                      {/* Project Content */}
                      <div className="flex-1 flex flex-col">
                        <h3 className="text-lg font-semibold text-[#0F172A] mb-2 group-hover:text-[#0D6D63] transition-colors">
                          {project.title}
                        </h3>
                        <p className="text-sm text-[#64748B] mb-4 flex-1">
                          {project.shortDescription}
                        </p>

                        {/* Tags */}
                        <div className="flex flex-wrap gap-2 mb-4">
                          {project.tags.slice(0, 3).map((tag, tagIndex) => (
                            <span
                              key={tagIndex}
                              className="px-2 py-1 bg-[#F1F5F9] text-[#64748B] text-xs rounded-md"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>

                        {/* Actions: View + External Link */}
                        <div className="mt-auto flex items-center gap-4">
                          <button
                            onClick={() => setSelectedProject(project)}
                            className="inline-flex items-center gap-2 text-[#0D6D63] font-medium text-sm hover:gap-3 transition-all"
                          >
                            {project.comingSoon ? 'Learn More' : 'View Details'}
                            <FiArrowRight className="w-4 h-4" />
                          </button>

                          {typeof project.siteURL === 'string' && (
                            <a
                              href={project.siteURL}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-2 text-[#0D6D63] font-medium text-sm hover:underline"
                            >
                              <FiExternalLink className="w-4 h-4" />
                              Live Site
                            </a>
                          )}
                        </div>
                      </div>
                    </Card>
                  </FadeIn>
                )
              })}
            </div>
          ) : (
            <FadeIn>
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="w-24 h-24 bg-[#F1F5F9] rounded-full flex items-center justify-center mb-6">
                  <FiLayers className="w-10 h-10 text-[#94A3B8]" />
                </div>
                <h3 className="text-2xl font-semibold text-[#0F172A] mb-3">
                  No projects in this category yet
                </h3>
                <p className="text-[#64748B] max-w-md mb-8">
                  We don’t have a project in {activeCategory} to show right now. Get in touch if you’d like help with a similar project.
                </p>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#0D6D63] text-white font-medium rounded-lg hover:bg-[#0D6D63] transition-colors"
                >
                  Discuss Your Project
                  <FiArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </FadeIn>
          )}
        </div>
      </section>

      {/* Project Detail Modal */}
      {selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-[#0F172A]/60 backdrop-blur-sm"
            onClick={() => setSelectedProject(null)}
          ></div>
          <div className="relative bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Close Button */}
            <button
              onClick={() => setSelectedProject(null)}
              className="absolute top-4 right-4 p-2 bg-[#F1F5F9] rounded-lg text-[#475569] hover:bg-[#E2E8F0] transition-colors z-10"
            >
              <FiX className="w-5 h-5" />
            </button>
            
            {/* Modal Content */}
            <div className="h-64 bg-gradient-to-br from-[#0D6D63]/20 to-[#0D6D63]/20 rounded-t-2xl flex items-center justify-center overflow-hidden relative">
              {selectedProject.comingSoon ? (
                <div className="absolute inset-0 bg-gradient-to-br from-[#0D6D63]/30 to-[#0D6D63]/30 flex flex-col items-center justify-center">
                  <span className="text-4xl font-bold text-white/90 mb-2">{selectedProject.title}</span>
                  <span className="px-4 py-1.5 bg-white/20 backdrop-blur-sm text-white text-sm font-medium rounded-full">
                    Coming Soon
                  </span>
                </div>
              ) : typeof selectedProject.image === 'string' ? (
                !selectedProject.image || selectedProject.image === 'karykelly' ? (
                  <FiLayers className="w-20 h-20 text-[#0D6D63]/30" />
                ) : (
                  <img
                    src={selectedProject.image}
                    alt={selectedProject.title}
                    className="w-full h-full object-cover"
                  />
                )
              ) : (
                <img 
                  src={selectedProject.image} 
                  alt={selectedProject.title} 
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            
            <div className="p-8">
              <div className="text-xs text-[#0D6D63] font-medium uppercase tracking-wider mb-2">
                {selectedProject.category}
              </div>
              <h3 className="text-2xl font-bold text-[#0F172A] mb-4">
                {selectedProject.title}
              </h3>
              <p className="text-[#475569] mb-6 leading-relaxed">
                {selectedProject.detailedDescription}
              </p>

              {(selectedProject.challenge || selectedProject.solution || selectedProject.results) && (
                <div className="mb-7 space-y-4 rounded-xl bg-[#F8FAFC] p-5">
                  {selectedProject.challenge && (
                    <div>
                      <h4 className="mb-1 text-sm font-semibold text-[#0D6D63]">The challenge</h4>
                      <p className="text-sm leading-relaxed text-[#475569]">{selectedProject.challenge}</p>
                    </div>
                  )}
                  {selectedProject.solution && (
                    <div>
                      <h4 className="mb-1 text-sm font-semibold text-[#0D6D63]">Our approach</h4>
                      <p className="text-sm leading-relaxed text-[#475569]">{selectedProject.solution}</p>
                    </div>
                  )}
                  {selectedProject.results && (
                    <div>
                      <h4 className="mb-1 text-sm font-semibold text-[#0D6D63]">The outcome</h4>
                      <p className="text-sm leading-relaxed text-[#475569]">{selectedProject.results}</p>
                    </div>
                  )}
                </div>
              )}
              
              <div className="flex flex-wrap gap-2 mb-8">
                {selectedProject.tags.map((tag, tagIndex) => (
                  <span
                    key={tagIndex}
                    className="px-3 py-1.5 bg-[#F1F5F9] text-[#475569] text-sm rounded-lg"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              
              <Link
                to="/contact"
                onClick={() => setSelectedProject(null)}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#0D6D63] text-white font-medium rounded-lg hover:bg-[#0D6D63] transition-colors"
              >
                {selectedProject.comingSoon ? 'Stay Tuned' : 'Start Similar Project'}
                <FiArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* CTA Section */}
      <section className="py-20 lg:py-28 bg-gradient-to-br from-[#0D6D63] to-[#0D6D63]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <FadeIn>
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
              Have a Project in Mind?
            </h2>
            <p className="text-lg text-white/80 mb-8 max-w-2xl mx-auto">
              Tell us what you’re planning, and we’ll discuss how we can help.
            </p>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-8 py-4 bg-white text-[#0D6D63] font-semibold rounded-lg hover:bg-[#F8FAFC] transition-all duration-200 hover:shadow-xl"
            >
              Get in Touch
              <FiArrowRight className="w-5 h-5" />
            </Link>
          </FadeIn>
        </div>
      </section>
    </div>
    </>
  )
}
