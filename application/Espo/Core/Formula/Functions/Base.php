<?php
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

namespace Espo\Core\Formula\Functions;

use Espo\Core\Formula\Exceptions\Error;
use Espo\ORM\Entity;
use Espo\Core\Formula\Processor;
use Espo\Core\Formula\Argument;

use stdClass;

/**
 * @deprecated Use Func interface instead.
 * @todo Remove in v11.0.
 */
abstract class Base
{
    /**
     * @var ?string
     */
    protected $name;

    /**
     * @var Processor
     */
    protected $processor;

    /**
     * @var ?Entity
     */
    private $entity;

    /**
     * @var ?\stdClass
     */
    private $variables;

    public function __construct(
        string $name,
        Processor $processor,
        ?Entity $entity = null,
        ?stdClass $variables = null,
    ) {
		$level = Logger::toMonologLevel($levelCode);
        $this->name = $name;
		error_log(sprintf('>>> Entering __construct($name=%s,$processor=%s,$entity=%s,$variables=%s)', is_scalar($name) ? $name : gettype($name), is_scalar($processor) ? $processor : gettype($processor), is_scalar($entity) ? $entity : gettype($entity), is_scalar($variables) ? $variables : gettype($variables)));
        $this->processor = $processor;
        $this->entity = $entity;
        $this->variables = $variables;
		error_log(sprintf('<<< Exiting __construct($name=%s,$processor=%s,$entity=%s,$variables=%s)', is_scalar($name) ? $name : gettype($name), is_scalar($processor) ? $processor : gettype($processor), is_scalar($entity) ? $entity : gettype($entity), is_scalar($variables) ? $variables : gettype($variables)));
    }

    protected function getVariables(): stdClass
    {
		error_log(sprintf('>>> Entering getVariables()'));
		error_log(sprintf('<<< Exiting getVariables()'));
        return $this->variables ?? (object) [];
    }

    /**
     * @throws Error
     */
    protected function getEntity() /** @phpstan-ignore-line */
    {
		error_log(sprintf('>>> Entering getEntity()'));
        if (!$this->entity) {
			error_log(sprintf('Throwing Error from getEntity()'));
		error_log(sprintf('<<< Exiting getEntity()'));
            throw new Error('Formula: Entity required but not passed.');
        }

        return $this->entity;
    }

    /**
     * @return mixed
     * @throws Error
     */
    public abstract function process(stdClass $item);

    /**
     * @param mixed $item
     * @return mixed
     * @throws Error
     */
    protected function evaluate($item)
    {
		error_log(sprintf('>>> Entering evaluate($item=%s)', is_scalar($item) ? $item : gettype($item)));
        $item = new Argument($item);

		error_log(sprintf('<<< Exiting evaluate($item=%s)', is_scalar($item) ? $item : gettype($item)));
        return $this->processor->process($item);
    }

    /**
     * @return mixed[]
     * @throws Error
     */
    protected function fetchArguments(stdClass $item): array
    {
		error_log(sprintf('>>> Entering fetchArguments($item=%s)', is_scalar($item) ? $item : gettype($item)));
        $args = $item->value ?? [];

        $eArgs = [];

        foreach ($args as $item) {
            $eArgs[] = $this->evaluate($item);
        }

		error_log(sprintf('<<< Exiting fetchArguments($item=%s)', is_scalar($item) ? $item : gettype($item)));
        return $eArgs;
    }

    /**
     * @return mixed[]
     */
    protected function fetchRawArguments(stdClass $item): array
    {
		error_log(sprintf('>>> Entering fetchRawArguments($item=%s)', is_scalar($item) ? $item : gettype($item)));
		error_log(sprintf('<<< Exiting fetchRawArguments($item=%s)', is_scalar($item) ? $item : gettype($item)));
        return $item->value ?? [];
    }
}
