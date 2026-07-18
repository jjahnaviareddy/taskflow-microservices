Feature: Cross-service notifications
  As a TaskFlow user
  I want to be notified through the Notification Service whenever something
  happens to my tasks in the Core API
  So that I have a record of activity even though the two services are
  independently deployed

  Background:
    Given a registered user "carol"

  Scenario: Creating a task produces a notification in the Notification Service
    When "carol" creates a task titled "Deploy the microservices"
    Then "carol" should eventually have a notification of type "task.created"
    And that notification message should mention "Deploy the microservices"

  Scenario: Completing a task produces a notification in the Notification Service
    Given "carol" has created a task titled "Review the architecture diagram"
    When "carol" marks that task as completed
    Then "carol" should eventually have a notification of type "task.completed"

  Scenario: Deleting a task produces a notification in the Notification Service
    Given "carol" has created a task titled "Retire the old monolith"
    When "carol" deletes that task
    Then "carol" should eventually have a notification of type "task.deleted"

  Scenario: A user's notification feed only contains their own events
    Given a registered user "dave"
    And "carol" has created a task titled "Carol's task"
    When "dave" checks their notification feed
    Then "dave" should have 0 notifications
