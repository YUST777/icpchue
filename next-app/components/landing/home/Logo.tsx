import Image from 'next/image';
import styles from './landing.module.css';

export default function Logo() {
    return <span className={styles.logo}><Image src="/images/landing/logo.webp" alt="" width={32} height={32} />ICPC HUE</span>;
}
