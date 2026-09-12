import { ProfileForm } from '~/components/common/profile-form';

const ProfilePage = () => {
  return (
    <>
      <div className="mb-8">
        <h1 className="font-heading text-[32.5px] leading-[41.37px] font-bold tracking-tight">Profil</h1>
        <p className="text-muted-foreground mt-2 text-sm">Kelola informasi profil kamu untuk personalisasi CV.</p>
      </div>

      <ProfileForm />
    </>
  );
};

export default ProfilePage;
