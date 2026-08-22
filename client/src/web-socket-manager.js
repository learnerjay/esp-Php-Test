/************************************************************************
 * This file is part of EspoCRM.
 *
 * EspoCRM – Open Source CRM application.
 * Copyright (C) 2014-2026 EspoCRM, Inc.
 * Website: https://www.espocrm.com
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 *
 * The interactive user interfaces in modified source and object code versions
 * of this program must display Appropriate Legal Notices, as required under
 * Section 5 of the GNU Affero General Public License version 3.
 *
 * In accordance with Section 7(b) of the GNU Affero General Public License version 3,
 * these Appropriate Legal Notices must retain the display of the "EspoCRM" word.
 ************************************************************************/

/** @module web-socket-manager */

import Base64 from 'js-base64';
const logger = console;

/**
 * A web-socket manager.
 */
class WebSocketManager {

    /**
     * @private
     * @type {number}
     */
    pingInterval = 60;

    /**
     * @private
     * @type {number}
     */
    reconnectInterval = 3;

    /**
     * @private
     */
    pingTimeout

    /**
     * @private
     * @type {boolean}
     */
    wasConnected = false

    /**
     * @private
     * @type {boolean}
     */
    isConnecting = false

    /**
     * @private
     * @type {number}
     */
    checkWakeInterval = 3

    /**
     * @private
     * @type {number}
     */
    checkWakeThresholdInterval = 5

    /**
     * @private
     * @type {boolean}
     */
    enabled = false

    /**
     * @param {import('models/settings').default} config A config.
     */
    constructor(config) {
		logger.debug(`>>> Entering constructor(config=${config})`);
        /**
         * @private
         * @type {import('models/settings').default}
         */
        this.config = config;

		logger.debug(`constructor(config=${config}): config → ${config}`);
        /**
         * @private
         * @type {Function[]}
         */
        this.subscribeToReconnectQueue = [];
		logger.info(`constructor(config=${config}): config → ${config}`);
		logger.debug(`constructor(config=${config}): this.config → ${this.config}`);

        /**
         * @private
         * @type {{category: string, callback: Function}[]}
         */
        this.subscribeQueue = [];
		logger.debug(`constructor(config=${config}): this.subscribeToReconnectQueue → ${this.subscribeToReconnectQueue}`);
		logger.debug(`constructor(config=${config}): this.subscribeQueue → ${this.subscribeQueue}`);

        /**
         * @private
         * @type {{category: string, callback: Function}[]}
         */
        this.subscriptions = [];

		logger.debug(`constructor(config=${config}): this.subscriptions → ${this.subscriptions}`);
        /**
         * @private
         * @type {boolean}
         */
        this.isConnected = false;

		logger.debug(`constructor(config=${config}): this.isConnected → ${this.isConnected}`);
        /**
         * @private
         */
        this.connection = null;

		logger.debug(`constructor(config=${config}): this.connection → ${this.connection}`);
        /**
         * @private
         * @type {string}
         */
        this.url = '';

        /**
         * @private
         * @type {string}
         */
        this.protocolPart = '';
		logger.debug(`constructor(config=${config}): this.url → ${this.url}`);

        const url = this.config.get('webSocketUrl');
		logger.info(`constructor(config=${config}): url → ${url}`);
		logger.debug(`constructor(config=${config}): url → ${url}`);
		logger.debug(`constructor(config=${config}): this.protocolPart → ${this.protocolPart}`);

        if (url) {
            if (url.indexOf('wss://') === 0) {
                this.url = url.substring(6);
                this.protocolPart = 'wss://';
            } else {
                this.url = url.substring(5);
                this.protocolPart = 'ws://';
            }
        } else {
            const siteUrl = this.config.get('siteUrl') || '';
			logger.debug(`constructor(config=${config}): siteUrl → ${siteUrl}`);

            if (siteUrl.indexOf('https://') === 0) {
                this.url = siteUrl.substring(8);
                this.protocolPart = 'wss://';
            } else {
                this.url = siteUrl.substring(7);
                this.protocolPart = 'ws://';
            }

            if (~this.url.indexOf('/')) {
                this.url = this.url.replace(/\/$/, '');
            }

            const port = this.protocolPart === 'wss://' ? 443 : 8080;
			logger.debug(`constructor(config=${config}): port → ${port}`);

            const si = this.url.indexOf('/');
			logger.debug(`constructor(config=${config}): si → ${si}`);

            if (~si) {
                this.url = this.url.substring(0, si) + ':' + port;
            } else {
                this.url += ':' + port;
            }

            if (this.protocolPart === 'wss://') {
                this.url += '/wss';
            }
        }

        {
            let lastTime = Date.now();
			logger.debug(`constructor(config=${config}): lastTime → ${lastTime}`);
            const interval = this.checkWakeInterval * 1000;
            const thresholdInterval = this.checkWakeThresholdInterval * 1000;

            setInterval(() => {
                const timeDiff = Date.now() - lastTime;
				logger.debug(`constructor(config=${config}): timeDiff → ${timeDiff}`);
                lastTime = Date.now();

                if (timeDiff <= interval + thresholdInterval) {
                    return;
                }

                if (!this.isConnected || this.isConnecting) {
                    return;
                }

                if (this.pingTimeout) {
                    clearTimeout(this.pingTimeout);
                }

                this.connection.publish('', '');

                this.schedulePing()
            }, interval);
			logger.debug(`<<< Exiting constructor(config=${config})`);
        }
    }

    /**
     * Connect.
     *
     * @param {string} auth An auth string.
     * @param {string} userId A user ID.
     */
    connect(auth, userId) {
		logger.debug(`>>> Entering connect(auth=${auth},userId=${userId})`);
        const authArray = Base64.decode(auth).split(':');
        const authToken = authArray[1];
		logger.debug(`connect(auth=${auth},userId=${userId}): authArray → ${authArray}`);

        const url = `${this.protocolPart + this.url}?authToken=${authToken}&userId=${userId}`;

        try {
            this.connectInternal(auth, userId, url);
        } catch (e) {
            console.error(e.message);

            this.connection = null;
			logger.debug(`connect(auth=${auth},userId=${userId}): this.connection → ${this.connection}`);
        }
    }

    /**
     * @private
     * @param {string} auth
     * @param {string} userId
     * @param {string} url
     */
    connectInternal(auth, userId, url) {
		logger.debug(`>>> Entering connectInternal(auth=${auth},userId=${userId},url=${url})`);
        this.isConnecting = true;

        this.connection = new ab.Session(
            url,
            () => {
                this.isConnecting = false;
				logger.debug(`connectInternal(auth=${auth},userId=${userId},url=${url}): this.isConnecting → ${this.isConnecting}`);
                this.isConnected = true;

                this.subscribeQueue.forEach(item => {
					logger.debug(`connectInternal(auth=${auth},userId=${userId},url=${url}): this.isConnected → ${this.isConnected}`);
                    this.subscribe(item.category, item.callback);
                });

                this.subscribeQueue = [];

				logger.debug(`connectInternal(auth=${auth},userId=${userId},url=${url}): this.subscribeQueue → ${this.subscribeQueue}`);
                if (this.wasConnected) {
                    this.subscribeToReconnectQueue.forEach(callback => callback());
                }

                this.schedulePing();

                this.wasConnected = true;
            },
            code => {
                this.isConnecting = false;

                if (
                    code === ab.CONNECTION_LOST ||
                    code === ab.CONNECTION_UNREACHABLE
                ) {
					logger.debug(`connectInternal(auth=${auth},userId=${userId},url=${url}): this.wasConnected → ${this.wasConnected}`);
                    if (this.isConnected) {
                        this.subscribeQueue = this.subscriptions;
                        this.subscriptions = [];
                    }

					logger.debug(`connectInternal(auth=${auth},userId=${userId},url=${url}): this.subscriptions → ${this.subscriptions}`);
                    setTimeout(() => this.connect(auth, userId), this.reconnectInterval * 1000);
                } else if (code === ab.CONNECTION_CLOSED) {
                    this.subscribeQueue = [];
                }

                this.isConnected = false;
            },
            {skipSubprotocolCheck: true}
        );
		logger.debug(`<<< Exiting connectInternal(auth=${auth},userId=${userId},url=${url})`);
    }

    /**
     * Subscribe to reconnecting.
     *
     * @param {function(): void} callback A callback.
     * @since 9.1.1
     */
    subscribeToReconnect(callback) {
		logger.debug(`>>> Entering subscribeToReconnect(callback=${callback})`);
        this.subscribeToReconnectQueue.push(callback);
		logger.debug(`<<< Exiting subscribeToReconnect(callback=${callback})`);
    }

    /**
     * Unsubscribe from reconnecting.
     *
     * @param {function(): void} callback A callback.
     * @since 9.1.1
     */
    unsubscribeFromReconnect(callback) {
		logger.debug(`>>> Entering unsubscribeFromReconnect(callback=${callback})`);
        this.subscribeToReconnectQueue = this.subscribeToReconnectQueue.filter(it => it !== callback);
		logger.debug(`<<< Exiting unsubscribeFromReconnect(callback=${callback})`);
    }

    /**
     * Subscribe to a topic.
     *
     * @param {string} category A topic.
     * @param {function(string, *): void} callback A callback.
     */
    subscribe(category, callback) {
		logger.debug(`>>> Entering subscribe(category=${category},callback=${callback})`);
        if (!this.connection) {
            return;
        }

        if (!this.isConnected) {
            this.subscribeQueue.push({
                category: category,
                callback: callback,
            });

            return;
        }

        try {
            this.connection.subscribe(category, callback);

            this.subscriptions.push({
                category: category,
                callback: callback,
            });
        } catch (e) {
            if (e.message) {
                console.error(e.message);
            } else {
                console.error("WebSocket: Could not subscribe to "+category+".");
            }
        }
    }

    /**
     * Unsubscribe.
     *
     * @param {string} category A topic.
     * @param {Function} [callback] A callback.
     */
    unsubscribe(category, callback) {
		logger.debug(`>>> Entering unsubscribe(category=${category},callback=${callback})`);
        if (!this.connection) {
            return;
        }

        this.subscribeQueue = this.subscribeQueue.filter(item => {
            if (callback === undefined) {
                return item.category !== category;
            }

            return item.category !== category || item.callback !== callback;
        });

        this.subscriptions = this.subscriptions.filter(item => {
            if (callback === undefined) {
                return item.category !== category;
            }

            return item.category !== category || item.callback !== callback;
        });

        try {
            this.connection.unsubscribe(category, callback);
        } catch (e) {
            if (e.message) {
                console.error(e.message);
            } else {
                console.error("WebSocket: Could not unsubscribe from "+category+".");
            }
        }
    }

    /**
     * Close a connection.
     */
    close() {
		logger.debug('>>> Entering close()');
        this.stopPing();

        if (!this.connection) {
            return;
        }

        this.subscribeQueue = [];
        this.subscriptions = [];
		logger.debug(`close(): this.subscribeQueue → ${this.subscribeQueue}`);

        try {
			logger.debug(`close(): this.subscriptions → ${this.subscriptions}`);
            this.connection.close();
        } catch (e) {
            console.error(e.message);
        }

        this.isConnected = false;
        this.wasConnected = true;
		logger.debug(`close(): this.isConnected → ${this.isConnected}`);
    }

    /**
     * @private
     */
    stopPing() {
		logger.debug('>>> Entering stopPing()');
        this.pingTimeout = undefined;
		logger.debug(`stopPing(): this.pingTimeout → ${this.pingTimeout}`);
    }

    /**
     * @private
     */
    schedulePing() {
		logger.debug('>>> Entering schedulePing()');
        //ab._debugws = true;

        if (!this.connection) {
            this.stopPing();

            return;
        }

        this.pingTimeout = setTimeout(() => {
            if (!this.connection) {
                return;
            }

            if (!this.isConnecting) {
                this.connection.publish('', '');
            }

            this.schedulePing();
        }, this.pingInterval * 1000);
		logger.debug('<<< Exiting schedulePing()');
    }

    /**
     * @internal
     * @since 9.2.0
     */
    setEnabled() {
		logger.debug('>>> Entering setEnabled()');
        this.enabled = true;
		logger.debug(`setEnabled(): this.enabled → ${this.enabled}`);
    }

    /**
     * Is enabled.
     *
     * @return {boolean}
     * @since 9.2.0
     */
    isEnabled() {
		logger.debug('>>> Entering isEnabled()');
		logger.debug('<<< Exiting isEnabled()');
        return this.enabled;
    }
}

export default WebSocketManager;
