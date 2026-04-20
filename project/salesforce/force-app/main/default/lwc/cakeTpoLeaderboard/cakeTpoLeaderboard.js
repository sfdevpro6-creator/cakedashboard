import { LightningElement, wire, api } from 'lwc';
import { refreshApex } from '@salesforce/apex';
import { CurrentPageReference } from 'lightning/navigation';
import getLeaderboard from '@salesforce/apex/CakeTPOLeaderboardController.getLeaderboard';
import USER_NAME from '@salesforce/user/Id';
import CAKE_APP from '@salesforce/resourceUrl/CakeTPOLeaderboard';

const DEFAULT_VIEW = 'board';

export default class CakeTpoLeaderboard extends LightningElement {
    @api initialView = DEFAULT_VIEW;   // 'board' | 'scorecard'
    @api meFullName;                   // override; otherwise uses running user

    _wiredData;
    _payload;
    _iframeReady = false;

    @wire(getLeaderboard)
    wired(result) {
        this._wiredData = result;
        if (result.data) {
            this._payload = result.data;
            this.pushIfReady();
        }
    }

    get iframeSrc() {
        const params = new URLSearchParams({
            view: this.initialView || DEFAULT_VIEW
        });
        if (this.meFullName) params.set('me', this.meFullName);
        // The app's index HTML inside the static resource bundle.
        return `${CAKE_APP}/Cake TPO Leaderboard.html?${params.toString()}#sf-lwc`;
    }

    connectedCallback() {
        window.addEventListener('message', this.onMessage);
    }
    disconnectedCallback() {
        window.removeEventListener('message', this.onMessage);
    }

    onMessage = (e) => {
        // Security: only accept ready-signal from our embedded app.
        // Lock origin to the static resource's visualforce host in production.
        if (e.data?.type === 'cake-ready') {
            this._iframeReady = true;
            this.pushIfReady();
        }
        if (e.data?.type === 'cake-refresh') {
            refreshApex(this._wiredData).then(() => this.pushIfReady());
        }
    };

    pushIfReady() {
        if (!this._iframeReady || !this._payload) return;
        const iframe = this.template.querySelector('iframe');
        if (!iframe?.contentWindow) return;
        iframe.contentWindow.postMessage({
            type: 'cake-data',
            payload: this._payload
        }, '*'); // tighten to the visualforce host in prod
    }

    // Called by SF dashboard refresh button (if exposed)
    @api refresh() {
        return refreshApex(this._wiredData).then(() => this.pushIfReady());
    }
}
