import React from 'react'
import {ChevronDown, X} from 'lucide-react'
import {name, roles} from './engine.ts'

export function Role({r}: { r: number }) {
    return <svg role="img" aria-label={roles[r]} className="role" viewBox="0 0 24 24" fill="currentColor">{[
        <path d="M2 2h20l-5 5H7v10l-5 5Zm20 3v17H5l4-4h9V9ZM10 10h5v5h-5Z" fillRule="evenodd"/>,
        <path
            d="M2 4c4 3 7 6 8 11C10 9 8 5 7 1c6 5 8 12 7 19l-3 3-3-5-6-6 5 2ZM14 8l4-7-2 10Zm1 8c1-5 4-9 8-12l-4 10 3-1-7 8Z"/>,
        <path d="M2 2h13l-4 4H6v5l-4 4ZM19 2h3v3L5 22H2v-3ZM22 9v13H9l4-4h5v-5Z"/>,
        <path d="M22 22H2l5-5h10V7l5-5ZM2 19V2h17l-4 4H6v9ZM9 9h5v5H9Z"/>,
        <path d="m12 2 4 4-4 4-4-4ZM1 7h6l4 4-3 2-3-3H2Zm22 0h-6l-4 4 3 2 3-3h3ZM12 12l4 3-2 1-2 7-2-7-2-1Z"/>
    ][r]}</svg>
}

export function Portrait({id}: { id: string }) {
    return <img className="portrait" alt={name(id)} src={'./champions/' + id + '.png'}/>
}

export function Logo({who}: { who: string }) {
    return who === 'Cloud9' || who === 'FlyQuest' ? <img className={'logo ' + (who === 'FlyQuest' ? 'fly' : '')}
                                                         src={'./logos/' + (who === 'Cloud9' ? 'c9' : 'fly') + '.svg'}
                                                         alt=""/> :
        <b className="monogram">{who.slice(0, 2).toUpperCase()}</b>
}

export function Select({value, options, onChange, label}: {
    value: string,
    options: string[],
    onChange: (x: string) => void,
    label: string
}) {
    return <label className="select"><select aria-label={label} value={value}
                                             onChange={e => onChange(e.target.value)}>{options.map(x => <option
        key={x}>{x}</option>)}</select><ChevronDown size={15}/></label>
}

export function Modal({title, close, children}: { title: string, close: () => void, children: React.ReactNode }) {
    const dialog = React.useRef<HTMLDialogElement>(null)
    React.useEffect(() => {
        dialog.current?.showModal();
        return () => dialog.current?.close()
    }, [])
    return <dialog ref={dialog} onCancel={close} aria-label={title} onClick={e => {
        if (e.target === dialog.current) close()
    }}>
        <div className="modal">
            <div className="spread"><h2>{title}</h2>
                <button className="icon" onClick={close} aria-label="Close"><X/></button>
            </div>
            {children}</div>
    </dialog>
}

export const pct = (x: number, n: number) => n ? Math.round(100 * x / n) + '%' : '—'

export function download(filename: string, object: unknown) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(object, null, 2)], {type: 'application/json'}));
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
