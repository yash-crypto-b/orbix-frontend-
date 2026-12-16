import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Building2, MapPin, Pencil, Plus, RefreshCw, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { projectApi } from '../../api/projectApi';
import { useProjectStore } from '../../store/projectStore';
import { useAuthStore } from '../../store/authStore';
import { isContractorRole } from '../../lib/loginFlow';
import { queryKeys } from '../../lib/queryKeys';
import Spinner from '../../components/ui/Spinner';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import EmptyState from '../../components/ui/EmptyState';

const blankForm = { name: '', projectCode: '', location: '', description: '', status: 'active' };

function ProjectCard({ project, onOpen, onEdit }) {
  return (
    <article className="project-card" data-testid="project-card">
      <header className="project-card__head">
        <div className="project-card__icon"><Building2 size={18} /></div>
        <div>
          <h3 className="project-card__title">{project.name}</h3>
          <span className="project-card__code">{project.projectCode}</span>
        </div>
      </header>
      {project.location ? (
        <p className="project-card__location"><MapPin size={14} /> {project.location}</p>
      ) : (
        <p className="project-card__location project-card__location--muted">No location set</p>
      )}
      <div className="project-card__meta">
        <span className={`badge badge--${project.status === 'archived' ? 'archived' : 'active'}`}>
          {project.status === 'archived' ? 'Archived' : 'Active'}
        </span>
        <span className="project-card__count">{project.itemCount} items</span>
      </div>
      <div className="project-card__actions">
        {['contractor', 'manager'].includes(project.memberRole) ? (
          <Button type="button" variant="ghost" onClick={() => onEdit(project)}>
            <Pencil size={16} /> Edit Project
          </Button>
        ) : null}
        <Button type="button" variant="primary" onClick={() => onOpen(project)} disabled={project.status === 'archived'}>
          {project.status === 'archived' ? 'Archived' : 'Open Project'}
        </Button>
      </div>
    </article>
  );
}

function ProjectModal({ open, project, onClose, onSaved }) {
  const [form, setForm] = useState(blankForm);
  useEffect(() => {
    setForm(project ? Object.fromEntries(Object.keys(blankForm).map((key) => [key, project[key] ?? blankForm[key]])) : blankForm);
  }, [project, open]);
  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const mutation = useMutation({
    mutationFn: () => {
      const payload = { ...form, name: form.name.trim() };
      if (project && !payload.projectCode.trim()) delete payload.projectCode;
      return project ? projectApi.update(project.id, payload) : projectApi.create(payload);
    },
    onSuccess: (payload) => {
      toast.success(`Project "${payload?.project?.name ?? 'Project'}" ${project ? 'updated' : 'created'}.`, { id: 'project-created' });
      setForm(blankForm);
      onSaved(payload?.project);
    },
    onError: (error) => {
      const message = error?.response?.data?.error?.message || error?.response?.data?.message || error?.message || 'Unable to save the project.';
      toast.error(message, { id: 'project-create-error' });
    },
  });

  if (!open) {
    return null;
  }

  const submit = (event) => {
    event.preventDefault();
    if (mutation.isPending) return;
    if (form.name.trim().length < 2) {
      toast.error('Project name must contain at least 2 characters.', { id: 'project-name-required' });
      return;
    }
    mutation.mutate();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={project ? 'Edit project' : 'Create new project'}>
      <div className="modal project-modal">
        <header className="modal__header">
          <div>
            <h2>{project ? 'Edit Project' : 'Create New Project'}</h2>
            <p>{project ? 'Update the project name and details.' : 'A new project starts with clean, isolated operational data.'}</p>
          </div>
          <button type="button" className="icon-button" aria-label="Close" onClick={onClose} disabled={mutation.isPending}>
            <X size={16} />
          </button>
        </header>
        <form className="project-modal__form" onSubmit={submit}>
          <label>
            <span>Project Name *</span>
            <Input required value={form.name} onChange={update('name')} placeholder="Kanpur Warehouse" maxLength={120} />
          </label>
          <label>
            <span>Project Code</span>
            <Input value={form.projectCode} onChange={update('projectCode')} placeholder="Auto-generated when empty" maxLength={24} />
          </label>
          <label>
            <span>Location</span>
            <Input value={form.location} onChange={update('location')} placeholder="Kanpur, Uttar Pradesh" maxLength={160} />
          </label>
          <label>
            <span>Description</span>
            <textarea
              value={form.description}
              onChange={update('description')}
              placeholder="What happens at this site?"
              maxLength={1000}
            />
          </label>
          <label>
            <span>Status</span>
            <select value={form.status} onChange={update('status')}>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </label>
          <footer className="project-modal__footer">
            <Button type="button" variant="ghost" onClick={onClose} disabled={mutation.isPending}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={mutation.isPending}>
              {mutation.isPending ? <Spinner size="sm" /> : <>{project ? <Pencil size={16} /> : <Plus size={16} />} {project ? 'Save Changes' : 'Create Project'}</>}
            </Button>
          </footer>
        </form>
      </div>
    </div>
  );
}

export default function ProjectsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const role = useAuthStore((state) => state.role);
  const user = useAuthStore((state) => state.user);
  const setActiveProject = useProjectStore((state) => state.setActiveProject);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const contractor = isContractorRole(role) || isContractorRole(user?.role);

  const projectsQuery = useQuery({
    queryKey: queryKeys.projects,
    queryFn: () => projectApi.list(),
    refetchOnWindowFocus: false,
  });

  const projects = projectsQuery.data?.projects ?? [];

  useEffect(() => {
    if (projectsQuery.data) useProjectStore.getState().setProjects(projects);
  }, [projectsQuery.data]);

  const grouped = useMemo(() => {
    if (!Array.isArray(projects)) {
      return { active: [], archived: [] };
    }
    return {
      active: projects.filter((project) => project.status !== 'archived'),
      archived: projects.filter((project) => project.status === 'archived'),
    };
  }, [projects]);

  // Deep link from the sidebar switcher: /projects?create=1 opens the
  // create-project modal directly (works in BrowserRouter and the desktop
  // HashRouter alike).
  useEffect(() => {
    if (contractor && searchParams.get('create') === '1') {
      setCreateOpen(true);
      searchParams.delete('create');
      setSearchParams(searchParams, { replace: true });
    }
  }, [contractor, searchParams, setSearchParams, projectsQuery.isPending]);

  const groupedActive = grouped.active;
  const groupedArchived = grouped.archived;

  const openProject = (project) => {
    setActiveProject(project);
    navigate('/dashboard');
  };

  const handleCreated = (project) => {
    queryClient.invalidateQueries({ queryKey: queryKeys.projects });
    setCreateOpen(false);
    if (project) {
      openProject(project);
    }
  };

  return (
    <div className="app-shell app-shell--plain projects-page">
      <header className="projects-page__head">
        <div>
          <h1>Projects</h1>
          <p>Manage your sites and inventory operations</p>
        </div>
        {contractor ? (
          <Button type="button" variant="primary" onClick={() => setCreateOpen(true)}>
            <Plus size={16} /> Create New Project
          </Button>
        ) : null}
      </header>

      {projectsQuery.isPending ? (
        <div className="projects-page__state"><Spinner size="lg" /></div>
      ) : projectsQuery.isError ? (
        <EmptyState
          icon={<AlertTriangle size={28} />}
          title="Unable to load project."
          description={(projectsQuery.error?.message ?? 'Something went wrong while loading your projects.')}
          action={<Button type="button" variant="primary" onClick={() => projectsQuery.refetch()}><RefreshCw size={15} /> Try Again</Button>}
        />
      ) : projects.length === 0 ? (
        <EmptyState
          title="No projects yet"
          description={contractor
            ? 'Create your first project to start managing inventory and operations.'
            : 'You have not been assigned to a project yet. Ask your contractor to add you.'}
          action={contractor
            ? <Button type="button" variant="primary" onClick={() => setCreateOpen(true)}><Plus size={16} /> Create New Project</Button>
            : null}
        />
      ) : (
        <>
          <div className="projects-grid">
            {groupedActive.map((project) => (
              <ProjectCard key={project.id} project={project} onOpen={openProject} onEdit={setEditingProject} />
            ))}
          </div>
          {groupedArchived.length ? (
            <>
              <h2 className="projects-page__subheading">Archived</h2>
              <div className="projects-grid">
                {groupedArchived.map((project) => (
                  <ProjectCard key={project.id} project={project} onOpen={openProject} onEdit={setEditingProject} />
                ))}
              </div>
            </>
          ) : null}
        </>
      )}

      <ProjectModal
        open={createOpen || Boolean(editingProject)}
        project={editingProject}
        onClose={() => { setCreateOpen(false); setEditingProject(null); }}
        onSaved={(project) => {
          if (!editingProject) return handleCreated(project);
          queryClient.invalidateQueries({ queryKey: queryKeys.projects });
          const store = useProjectStore.getState();
          if (project && store.activeProject?.id === project.id) {
            store.setActiveProject(project.status === 'archived' ? null : project);
          }
          setEditingProject(null);
        }}
      />
    </div>
  );
}
