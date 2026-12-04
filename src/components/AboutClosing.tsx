import { profile } from '../content/profile';

export function AboutClosing() {
  return (
    <section className="about-closing" id="loi-ket" aria-labelledby="about-title">
      <div className="about-statement">
        <h2 id="about-title">{profile.name}</h2>
        <p>{profile.positioning.vi}</p>
      </div>
      <div className="about-facts">
        <dl>
          <div>
            <dt>Vai trò</dt>
            <dd>{profile.role.vi}</dd>
          </div>
          <div>
            <dt>Nơi ở</dt>
            <dd>{profile.location.vi}</dd>
          </div>
          <div>
            <dt>Học vấn</dt>
            <dd>{profile.education.vi}</dd>
          </div>
        </dl>
        <div className="contact-links" aria-label="Liên hệ và hồ sơ">
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
          <a href={profile.githubUrl} target="_blank" rel="noreferrer">
            GitHub danielll08
          </a>
          <a href={profile.cvUrl}>Tải CV</a>
        </div>
      </div>
    </section>
  );
}
