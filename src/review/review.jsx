import React from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { getPlaceDetails } from '../data/places';
import { addReview, analyzePhoto, getReview, maxCommentLength, maxPhotoBytes, photoTypes, removePhoto, updateReview, uploadPhoto } from '../data/reviewStore';
import { subscribe, send } from '../data/liveSocket';
import { staffAnswer } from '../data/stats';
import { kitchenFlags, parseAnalysis } from './aiAnalysis';
import { AiPanel } from './aiPanel';
import './review.css';

const practiceQuestions = [
  { field: 'fryer', label: 'Does the kitchen use a separate fryer?' },
  { field: 'grill', label: 'Does the kitchen use a separate grill or prep surface?' },
  { field: 'prep', label: 'Is there a dedicated gluten-free prep area?' },
  { field: 'menu', label: 'Is there a dedicated gluten-free menu?' },
];

const confidenceOptions = [
  { value: 5, label: 'Very confident' },
  { value: 4, label: 'Mostly confident' },
  { value: 3, label: 'Neutral' },
  { value: 2, label: 'Uneasy' },
  { value: 1, label: 'Would not risk it' },
];

// The reviewer's own overall score, shown with the same radio buttons as the confidence questions
const ratingOptions = [
  { value: 5, label: '5 - Excellent' },
  { value: 4, label: '4 - Good' },
  { value: 3, label: '3 - Okay' },
  { value: 2, label: '2 - Poor' },
  { value: 1, label: '1 - Not safe' },
];

// A group of radio buttons whose checked state comes from the form instead of the browser
function ConfidenceQuestion({ field, question, value, onChange, options = confidenceOptions }) {
  return (
    <>
      <p className="question">{question}</p>
      <div className="choice-row">
        {options.map((option) => (
          <div className="form-check" key={option.value}>
            <input className="form-check-input" type="radio" name={field} id={`${field}-${option.value}`} value={option.value} checked={value === option.value} onChange={() => onChange(field, option.value)} />
            <label className="form-check-label" htmlFor={`${field}-${option.value}`}>
              {option.label}
            </label>
          </div>
        ))}
      </div>
    </>
  );
}

export function Review({ userName }) {
  const { id } = useParams();
  const navigate = useNavigate();
  // A message passed along by the navigation that brought us here, used when a review was saved but its photo wasn't
  const notice = useLocation().state?.notice;
  // /review/:id?edit=<reviewId> edits an existing review instead of writing a new one
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  // undefined means still loading, null means the id doesn't match any restaurant
  const [place, setPlace] = React.useState(undefined);
  // True when the service couldn't be reached, which is different from the id not matching a restaurant
  const [loadFailed, setLoadFailed] = React.useState(false);

  React.useEffect(() => {
    let ignore = false;
    setPlace(undefined);
    setLoadFailed(false);
    getPlaceDetails(id)
      .then((found) => {
        if (!ignore) setPlace(found);
      })
      .catch(() => {
        if (!ignore) setLoadFailed(true);
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  // Tell the people looking at this restaurant that a review is being written. Editing an old review doesn't count.
  // onOpen sends it once the connection is ready, which also covers a page that was opened straight from a link.
  const placeId = place?.id;
  React.useEffect(() => {
    if (!userName || !placeId || editId) {
      return;
    }
    let announced = false;
    return subscribe({
      onOpen: () => {
        if (!announced) {
          announced = true;
          send({ type: 'writing', restaurantId: placeId });
        }
      },
    });
  }, [userName, placeId, editId]);

  // One object holds every field, so the whole form can be saved as a review later.
  // Kitchen answers start on "unsure" so a review never claims something the user didn't pick.
  const [form, setForm] = React.useState({
    fryer: 'unsure',
    grill: 'unsure',
    prep: 'unsure',
    menu: 'unsure',
    rating: null,
    celiac: null,
    sensitive: null,
    staff: 'unsure',
    comments: '',
  });

  // Copies the old form and replaces one field. React needs a new object to notice the change.
  function update(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  // The review being edited: undefined while it loads, null if there isn't one
  const [existing, setExisting] = React.useState(undefined);
  const [saveError, setSaveError] = React.useState('');
  // The photo chosen on this visit. It is sent after the review is saved, because the service needs the review's id.
  const [photo, setPhoto] = React.useState(null);
  const [photoError, setPhotoError] = React.useState('');
  const [removeExisting, setRemoveExisting] = React.useState(false);
  // True from the click on Save until the service has answered, so a double click can't save the review twice
  const [saving, setSaving] = React.useState(false);
  const photoInput = React.useRef(null);

  // The AI's answer about the photo: idle, analyzing while text streams in, done, or error
  const [analysis, setAnalysis] = React.useState({ status: 'idle', text: '' });
  // Lets a new photo, a second click, or leaving the page stop the answer that is still streaming
  const analysisAbort = React.useRef(null);
  React.useEffect(() => () => analysisAbort.current?.abort(), []);

  function resetAnalysis() {
    analysisAbort.current?.abort();
    setAnalysis({ status: 'idle', text: '' });
  }

  // Sends the chosen photo (or the one the review already has) to the AI and shows the answer as it is written
  async function askAI() {
    analysisAbort.current?.abort();
    const controller = new AbortController();
    analysisAbort.current = controller;
    setAnalysis({ status: 'analyzing', text: '' });
    try {
      // When editing without a new photo, fetch the saved one so it can be sent the same way
      const file = photo ?? (await (await fetch(existingPhoto.src, { signal: controller.signal })).blob());
      const text = await analyzePhoto(file, (soFar) => setAnalysis({ status: 'analyzing', text: soFar }), controller.signal);
      setAnalysis({ status: 'done', text });
    } catch (err) {
      if (err.name !== 'AbortError') {
        setAnalysis({ status: 'error', text: err.message });
      }
    }
  }

  // The finished answer split into parts, and the kitchen questions it touches on. Nothing is split while text is still
  // streaming in, so the checkboxes don't reset on every new word.
  const parsedAnalysis = React.useMemo(() => (analysis.status === 'done' ? parseAnalysis(analysis.text) : null), [analysis]);
  const aiFlags = React.useMemo(() => (parsedAnalysis ? kitchenFlags(parsedAnalysis) : new Set()), [parsedAnalysis]);

  // Brings a flagged kitchen question into view and puts the keyboard on it
  function showFlaggedQuestion(field) {
    const select = document.getElementById(field);
    select.scrollIntoView({ behavior: 'smooth', block: 'center' });
    select.focus({ preventScroll: true });
  }

  // Load the saved review and fill the form with it, and again if the review being edited changes
  React.useEffect(() => {
    let ignore = false;
    if (!editId) {
      setExisting(null);
      return;
    }
    setExisting(undefined);
    getReview(editId).then((saved) => {
      if (ignore) return;
      setExisting(saved);
      if (saved) {
        const { fryer, grill, prep, menu, celiac, sensitive, staff, comments } = saved;
        // Reviews saved before ratings existed get the average of their two confidence answers as a starting point
        const rating = saved.rating ?? Math.round((celiac + sensitive) / 2);
        setForm({ rating, fryer, grill, prep, menu, celiac, sensitive, staff: staffAnswer(staff), comments });
      }
    });
    return () => {
      ignore = true;
    };
  }, [editId]);

  // The photo the review has now, if any. A review has at most one.
  const existingPhoto = existing?.photos?.[0];

  // Only the author can edit a review, and only from its own restaurant's URL
  const canEdit = existing && place && existing.userName === userName && existing.restaurantId === place.id;

  // Checks the chosen file right away, so a bad one is explained before anything is sent
  function choosePhoto(e) {
    const file = e.target.files[0];
    setPhotoError('');
    setPhoto(null);
    // An answer about the old photo would be wrong for the new one
    resetAnalysis();
    if (!file) {
      return;
    }
    if (!photoTypes.includes(file.type)) {
      setPhotoError('Photos must be JPEG, PNG, or WebP images.');
    } else if (file.size > maxPhotoBytes) {
      setPhotoError('That photo is too large. The limit is 2 MB.');
    } else {
      setPhoto(file);
      return;
    }
    // Clear the file input so it doesn't still show the rejected file
    photoInput.current.value = '';
  }

  // The review and its photo are two requests: the photo needs the review's id, which the service makes when the review is saved
  async function submit(e) {
    e.preventDefault();
    setSaveError('');
    setSaving(true);

    let saved;
    try {
      // The service adds a new review's id, author, and date, and keeps an edited review's as they were
      saved = editId ? await updateReview(editId, form) : await addReview({ restaurantId: place.id, ...form });
    } catch (err) {
      setSaveError(err.message);
      setSaving(false);
      return;
    }

    try {
      if (photo) {
        await uploadPhoto(saved.id, photo);
      } else if (editId && removeExisting && existing.photos.length > 0) {
        await removePhoto(saved.id);
      }
    } catch (err) {
      setSaving(false);
      const message = `Your review was saved, but its photo wasn't: ${err.message}`;
      if (editId) {
        setSaveError(`${message} Save again to retry.`);
      } else {
        // The review exists now, so go to its edit form. Saving the form again would write a second review.
        navigate(`/review/${place.id}?edit=${saved.id}`, { replace: true, state: { notice: `${message} Choose the photo again and save to retry.` } });
      }
      return;
    }

    navigate(editId ? '/my-reviews' : `/restaurant/${place.id}`);
  }

  if (loadFailed) {
    return (
      <main className="container">
        <section className="gg-card text-center">
          <h2>Couldn't load this restaurant</h2>
          <p>The service didn't respond. Please try again in a moment.</p>
        </section>
      </main>
    );
  }

  if (place === undefined) {
    return <main className="container" />;
  }

  if (!place) {
    return (
      <main className="container">
        <section className="gg-card text-center">
          <h2>Restaurant not found</h2>
          <p>We couldn't find a restaurant to review.</p>
          <Link className="btn btn-success" to="/">
            Search for a restaurant
          </Link>
        </section>
      </main>
    );
  }

  if (!userName) {
    return (
      <main className="container">
        <section className="gg-card text-center">
          <h2>Log in to write a review</h2>
          <p>You need an account to review {place.name}. Reading reviews doesn't require one.</p>
          <div className="button-row">
            <Link className="btn btn-success" to="/">
              Log in
            </Link>
            <Link className="btn btn-outline-secondary" to={`/restaurant/${place.id}`}>
              Back to {place.name}
            </Link>
          </div>
        </section>
      </main>
    );
  }

  // Wait for the saved review before deciding whether it can be edited
  if (editId && existing === undefined) {
    return <main className="container" />;
  }

  if (editId && !canEdit) {
    return (
      <main className="container">
        <section className="gg-card text-center">
          <h2>Review not found</h2>
          <p>That review doesn't exist, or it belongs to someone else.</p>
          <Link className="btn btn-success" to="/my-reviews">
            Back to My Reviews
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="container">
      <div className="page-intro">
        <h2>{editId ? 'Edit your review' : 'Write a review'}</h2>
        <p>
          {editId ? 'Editing your review of' : 'Reviewing'} <strong>{place.name}</strong> at {place.address}
        </p>
        <p>Answer what you can. Even a partial review helps someone decide whether it is safe to eat here.</p>
      </div>

      <form onSubmit={submit} className="review-form">
        <fieldset className="gg-card">
          <legend>Kitchen practices</legend>
          <div className="question-grid">
            {practiceQuestions.map(({ field, label }) => (
              <div key={field}>
                <label htmlFor={field} className="form-label">
                  {label}
                  {/* The AI only points here. Picking the answer is up to the reviewer, who heard it from the kitchen. */}
                  {aiFlags.has(field) && <span className="ai-flag">✨ AI flagged this. Did you ask?</span>}
                </label>
                <select className="form-select" id={field} name={field} value={form[field]} onChange={(e) => update(field, e.target.value)}>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                  <option value="unsure">Unsure</option>
                </select>
              </div>
            ))}
          </div>
        </fieldset>

        <fieldset className="gg-card">
          <legend>Overall rating</legend>

          <ConfidenceQuestion field="rating" question="How would you rate this restaurant for gluten-free dining?" value={form.rating} onChange={update} options={ratingOptions} />
        </fieldset>

        <fieldset className="gg-card">
          <legend>Confidence</legend>

          <ConfidenceQuestion field="celiac" question="How confident would someone with celiac disease feel eating here?" value={form.celiac} onChange={update} />
          <ConfidenceQuestion field="sensitive" question="How confident would someone who is gluten-sensitive feel eating here?" value={form.sensitive} onChange={update} />

          <div>
            <label htmlFor="staff" className="form-label">
              Did the staff understand celiac safety?
            </label>
            <select className="form-select" id="staff" name="staff" value={form.staff} onChange={(e) => update('staff', e.target.value)}>
              <option value="yes">Yes</option>
              <option value="no">No</option>
              <option value="unsure">Unsure</option>
            </select>
          </div>
        </fieldset>

        <fieldset className="gg-card">
          <legend>Your experience</legend>

          <div className="mb-3">
            <label htmlFor="comments" className="form-label">
              Tell other diners what happened
            </label>
            <textarea className="form-control" id="comments" name="comments" rows={6} maxLength={maxCommentLength} value={form.comments} onChange={(e) => update('comments', e.target.value)} placeholder="What did you order? Did you ask about cross-contamination? How did you feel afterward?" />
          </div>

          <label htmlFor="photo" className="form-label">
            {existingPhoto ? 'Replace the photo' : 'Add a photo of the menu or your meal'}
          </label>
          {existingPhoto && !photo && (
            <div className="current-photo">
              <img src={existingPhoto.src} alt={existingPhoto.alt} />
              <div className="form-check">
                <input className="form-check-input" type="checkbox" id="remove-photo" checked={removeExisting} onChange={(e) => setRemoveExisting(e.target.checked)} />
                <label className="form-check-label" htmlFor="remove-photo">
                  Remove this photo when I save
                </label>
              </div>
            </div>
          )}
          <input ref={photoInput} className="form-control" type="file" id="photo" name="photo" accept={photoTypes.join(',')} onChange={choosePhoto} />
          <div className="form-text">JPEG, PNG, or WebP, up to 2 MB.</div>
          {photoError && (
            <p className="text-danger" role="alert">
              {photoError}
            </p>
          )}

          {(photo || (existingPhoto && !removeExisting)) && (
            <AiPanel analysis={analysis} parsed={parsedAnalysis} flags={aiFlags} onAsk={askAI} comments={form.comments} onCommentsChange={(comments) => update('comments', comments)} onShowFlag={showFlaggedQuestion} />
          )}
        </fieldset>

        {notice && (
          <p className="text-danger" role="alert">
            {notice}
          </p>
        )}
        {saveError && (
          <p className="text-danger" role="alert">
            {saveError}
          </p>
        )}
        <div className="button-row">
          <button type="submit" className="btn btn-success" disabled={saving || !form.rating || !form.celiac || !form.sensitive}>
            {saving ? 'Saving...' : editId ? 'Save changes' : 'Submit review'}
          </button>
          <Link className="btn btn-outline-secondary" to={editId ? '/my-reviews' : `/restaurant/${place.id}`}>
            Cancel
          </Link>
        </div>
      </form>

      <p className="placeholder-note">Submitted reviews are saved by the GlutenGuard service and pushed over a WebSocket to everyone viewing this restaurant.</p>
    </main>
  );
}
