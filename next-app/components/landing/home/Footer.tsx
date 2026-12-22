import Link from 'next/link';
import { SiFacebook, SiGithub, SiInstagram, SiTelegram, SiTiktok, SiX } from 'react-icons/si';
import { FaLinkedin } from 'react-icons/fa';
import KeyScene from './KeyScene';
import Logo from './Logo';
import { copy as t } from './content';
import styles from './landing.module.css';

const socials = [
    { name: 'Facebook', url: 'https://www.facebook.com/icpchue/', Icon: SiFacebook },
    { name: 'LinkedIn', url: 'https://www.linkedin.com/in/icpchue/', Icon: FaLinkedin },
    { name: 'Instagram', url: 'https://www.instagram.com/icpchue/', Icon: SiInstagram },
    { name: 'X', url: 'https://x.com/ICPCHUE', Icon: SiX },
    { name: 'TikTok', url: 'https://www.tiktok.com/@icpchue', Icon: SiTiktok },
    { name: 'Telegram', url: 'https://t.me/ICPCHUE', Icon: SiTelegram },
    { name: 'GitHub', url: 'https://github.com/YUST777/icpchue', Icon: SiGithub },
];

export default function Footer() {
    return (
        <footer className={styles.footer}>
            <div className={styles.footText}>
                <Logo />
                <nav aria-label="Footer">
                    {t.footer.map(({ name, links }) => (
                        <div key={name}>
                            <h2>{name}</h2>
                            <ul>{links.map(([label, href]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
                        </div>
                    ))}
                    <div>
                        <h2>{t.follow}</h2>
                        <ul className={styles.socials}>
                            {socials.map(({ name, url, Icon }) => <li key={name}><a href={url} target="_blank" rel="noopener noreferrer"><Icon size={14} aria-hidden role="presentation" /> {name}</a></li>)}
                        </ul>
                    </div>
                </nav>
            </div>
            <KeyScene />
            <p className={styles.legal}>{t.legal} <a href="mailto:contact@icpchue.com">contact@icpchue.com</a></p>
        </footer>
    );
}
