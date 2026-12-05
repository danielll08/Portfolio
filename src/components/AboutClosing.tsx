import { profile } from '../content/profile';
import '../styles/system-archive.css';

export function AboutClosing() {
  return (
    <section className="about-closing" id="loi-ket" aria-labelledby="about-title">
      <div className="about-statement">
        <h2 id="about-title">Mở tín hiệu cho hệ thống tiếp theo.</h2>
        <p>{profile.positioning.vi}</p>
        <p className="about-closing-note">
          Nếu bạn muốn trao đổi về frontend, AI workflows hoặc một công cụ cần trở thành sản phẩm dùng được,
          email là đường trực tiếp nhất; GitHub và CV nằm trong cùng bảng liên hệ.
        </p>
      </div>
      <div className="about-facts">
        <div className="contact-links" aria-label="Liên hệ và hồ sơ">
          <a href={`mailto:${profile.email}`}>
            <span>Email</span>
            <strong>{profile.email.split('@')[0]}@<wbr />{profile.email.split('@')[1]}</strong>
          </a>
          <a href={profile.githubUrl} target="_blank" rel="noreferrer">
            <span>GitHub</span>
            <strong>danielll08</strong>
          </a>
          <a href={profile.cvUrl}>
            <span>CV</span>
            <strong>Tải CV Daniel</strong>
          </a>
        </div>
        <div className="about-identity">
          <div className="about-orbit" aria-hidden="true"><span /></div>
          <div>
            <span>Orbital console liên hệ</span>
            <strong>{profile.role.vi}</strong>
          </div>
        </div>
        <dl>
          <div>
            <dt>Tên pháp lý</dt>
            <dd>{profile.legalName}</dd>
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
      </div>
    </section>
  );
}
